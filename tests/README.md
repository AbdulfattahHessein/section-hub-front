# SectionHub E2E

Playwright tests for SectionHub: the permission matrix, the area guards, and the screens the four
roles use every day. A separate package on purpose — the Angular app's build and its `package.json`
are untouched, and the suite runs against a deployed site, not a dev server.

اختبارات Playwright لمشروع SectionHub: مصفوفة الصلاحيات، والتحويلات بين مناطق الاستخدام، والشاشات
الأساسية للأدوار الأربعة. الحزمة منفصلة عن التطبيق عمدًا، فلا تمس بناء الأنغولار ولا `package.json`
الخاص به، وتعمل على نسخة منشورة لا على سيرفر تطوير.

---

## English

### Setup

```bash
cd tests
npm ci                 # or: npm install
npx playwright install chromium
```

### Run

```bash
npm test                                   # everything, against the live site
BASE_URL=http://localhost:4200 npm test     # against a local `ng serve`
npx playwright test e2e/permissions.spec.ts # one file
npx playwright test --headed                # watch it
npm run report                              # open the HTML report
```

### Environment

| Variable | Meaning | Default |
|---|---|---|
| `BASE_URL` | The site under test | `https://section-hub.runasp.net` |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | Administrator | `admin@sectionhub.local` / `Admin@123456` |
| `E2E_DOCTOR_EMAIL` | Doctor (leads offerings) | `lead@sectionhub.local` |
| `E2E_DOCTOR2_EMAIL` | A second doctor, for the cross-doctor cases | `lead2@sectionhub.local` |
| `E2E_TA_EMAIL` | TA | `ta@sectionhub.local` |
| `E2E_TA3_EMAIL` | A second TA, for the cross-TA cases | `ta3@sectionhub.local` |
| `E2E_STUDENT_EMAIL` | Student | `student@sectionhub.local` |
| `E2E_STUDENT2_EMAIL` | A second student | `student2@sectionhub.local` |
| `E2E_PASSWORD` | Shared password for the seeded non-admin accounts | `Test@123456` |

Point the `E2E_*` variables at your own environment's accounts. The defaults are the demo accounts
the API seeds in Development (`Database/Seeders/DemoUsersSeedData.cs`).

### Rate limits — why the suite signs in once

The API allows **five logins per minute per IP** and **100 requests per minute per account**.

- `auth.setup.ts` signs each role in **once** and saves the session to `.auth/<role>.json`, reused
  by every spec. A session younger than 20 minutes is reused instead of re-signing in. Delete
  `.auth/` to force a fresh sign-in.
- `apiGet` waits out a `429` (up to twice, 20 s apart) instead of failing the test, so a run that
  brushes the per-account window does not look like a broken page.
- The suite runs with `workers: 1` and `fullyParallel: false`: the accounts are shared, so parallel
  specs would spend the same per-account budget twice.

### Data policy — read-only by design

Every test in this suite **reads**. None of them creates, edits or deletes a record, so a run leaves
the site exactly as it found it. That is deliberate: the suite is meant to be safe against a live
faculty database.

If you add a test that must write, follow these rules:

1. Create your own record, never reuse a seeded one. Name it `E2E <purpose> <date>`.
2. Delete it in the same test (use a `finally` block or an `afterEach`), and assert that it is gone.
3. Never modify a seeded account, section, offering or grade — assert on them, do not touch them.
4. If a delete path does not exist for what you created, do not reach into the database: fail the
   test and report it. (This is how BUG-05 was found.)

### What is covered

| File | Covers |
|---|---|
| `e2e/auth.setup.ts` | One API sign-in per role, session saved for the run |
| `e2e/permissions.spec.ts` | Role permission counts (79/38/30/5); a student refused on staff endpoints; staff refused on `/api/me/*`; a TA refused on a section he does not teach; a doctor refused on another doctor's offering; a student's own sections only; the BUG-01 regression set (own-section student readable, staff account refused, narrowed term refused, admin reads anyone) |
| `e2e/ui.spec.ts` | Sign-in page in Arabic/RTL, wrong password, area redirects, an administrative address landing on «لا صلاحية» (BUG-02), unknown address, the TA home screen's flagged rows |
| `e2e/student.spec.ts` | Every student page opens with real content, his own section page, a foreign section is not a page, no staff links in the student menu |
| `e2e/staff.spec.ts` | TA screens, the attendance sheet download, the doctor's gradebook and audit, the administrator's user and role lists |

### Cleanup of the run itself

```bash
rm -rf .auth test-results playwright-report
```

`.auth/` holds session cookies — never commit it (see `.gitignore` note below). `test-results/` and
`playwright-report/` are artifacts.

### Conventions

- Discover data from the API as an administrator, then assert the rule. Never hard-code a GUID or a
  seeded name.
- A test that fails because a rule is broken is a finding: report it, do not loosen the assertion.
- One assertion per behaviour, and the failure message should name the path or the account.

---

## العربية

### التثبيت

```bash
cd tests
npm ci
npx playwright install chromium
```

### التشغيل

```bash
npm test                        # كل الاختبارات على الموقع الحي
BASE_URL=http://localhost:4200 npm test   # على نسخة محلية
npx playwright test e2e/permissions.spec.ts   # ملف واحد
npm run report                  # تقرير HTML
```

### متغيّرات البيئة

| المتغيّر | المعنى | القيمة الافتراضية |
|---|---|---|
| `BASE_URL` | الموقع تحت الاختبار | `https://section-hub.runasp.net` |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | حساب الأدمن | `admin@sectionhub.local` / `Admin@123456` |
| `E2E_DOCTOR_EMAIL` و`E2E_DOCTOR2_EMAIL` | دكتوران (للحالات بين دكتورين) | `lead@` و`lead2@` |
| `E2E_TA_EMAIL` و`E2E_TA3_EMAIL` | معيدان (للحالات بين معيدين) | `ta@` و`ta3@` |
| `E2E_STUDENT_EMAIL` و`E2E_STUDENT2_EMAIL` | طالبان | `student@` و`student2@` |
| `E2E_PASSWORD` | كلمة مرور الحسابات المزروعة غير الإدارية | `Test@123456` |

القيم الافتراضية هي الحسابات التجريبية التي يزرعها الـAPI في بيئة التطوير. غيّرها بحسابات بيئتك.

### حدود الطلبات — ولماذا يدخل الاختبار مرة واحدة

الـAPI يسمح بـ**خمس محاولات دخول في الدقيقة لكل IP**، و**١٠٠ طلب في الدقيقة لكل حساب**.

- `auth.setup.ts` يسجّل دخول كل دور **مرة واحدة** ويحفظ الجلسة في `.auth/<role>.json`، وكل
  الاختبارات تعيد استخدامها. الجلسة الأحدث من ٢٠ دقيقة تُعاد استخدامها بدل تسجيل دخول جديد.
  امسح مجلد `.auth/` لإجبار تسجيل دخول جديد.
- `apiGet` ينتظر انتهاء `429` (مرتين كحد أقصى بفاصل ٢٠ ثانية) بدل إفشال الاختبار، حتى لا تظهر
  الحزمة كأن الصفحة مكسورة.
- الحزمة تعمل بـ`workers: 1` وبلا توازٍ: الحسابات مشتركة، فالتوازي يستهلك ميزانية الحساب مرتين.

### سياسة البيانات — قراءة فقط بالتصميم

كل اختبار في الحزمة **يقرأ**. لا شيء يُنشأ أو يُعدّل أو يُحذف، فالجولة تترك الموقع كما وجدته.
هذا مقصود: الحزمة آمنة على قاعدة بيانات كلية حقيقية.

لو أضفت اختبارًا يحتاج كتابة، اتبع القواعد الآتية:

1. اعمل سجلك الخاص، ولا تعِد استخدام سجل مزروع. سمّه `E2E <الغرض> <التاريخ>`.
2. امسحه في نفس الاختبار (بـ`finally` أو `afterEach`)، وتأكد أنه اختفى.
3. لا تعدّل حسابًا أو سكشنًا أو طرحًا أو درجة مزروعة — تحقق منها فقط.
4. لو مفيش مسار حذف لما أنشأته، لا تلمس قاعدة البيانات: أفشل الاختبار وأبلغ. (هكذا اكتُشف BUG-05.)

### ما تغطيه الحزمة

| الملف | التغطية |
|---|---|
| `auth.setup.ts` | تسجيل دخول واحد لكل دور وحفظ الجلسة |
| `permissions.spec.ts` | أعداد صلاحيات الأدوار (٧٩/٣٨/٣٠/٥)، الطالب على مسارات الموظفين، الموظف على `/api/me/*`، المعيد على سكشن غيره، الدكتور على طرح غيره، سكاشن الطالب، وحالات BUG-01 الأربعة |
| `ui.spec.ts` | شاشة الدخول عربية RTL، كلمة مرور خاطئة، التحويلات بين المناطق، عنوان إداري يوصل «لا صلاحية» (BUG-02)، عنوان مجهول، ولوحة المعيد |
| `student.spec.ts` | كل صفحات الطالب بمحتوى حقيقي، صفحة سكشنه، سكشن غير مسجّل فيه، وقائمة بلا روابط موظفين |
| `staff.spec.ts` | شاشات المعيد وتنزيل شيت الحضور، شيت درجات الدكتور وسجل التغييرات، وقوائم الأدمن |

### تنظيف آثار التشغيل

```bash
rm -rf .auth test-results playwright-report
```

`.auth/` فيه كوكيز الجلسات — لا يُرفع للريبو. و`test-results/` و`playwright-report/` مخرجات.

### قواعد الكتابة

- اقرأ البيانات من الـAPI بحساب أدمن ثم اختبر القاعدة. لا تكتب معرّفًا ثابتًا ولا اسمًا مزروعًا.
- الاختبار الذي يفشل لأن قاعدة مكسورة هو **نتيجة**: أبلغ عنها، ولا تُرخِ التوقّع.
