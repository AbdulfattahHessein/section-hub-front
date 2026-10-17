import { Component, OnInit, inject, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DashboardService, WeekDetailDto } from '../../services/dashboard.service';

/**
 * محتوى أسبوع سكشن — يُعرض كمقصّ inside accordion داخل صف الأجندة.
 * بيتحمل مرة واحدة عند الإنشاء (الركن بيفتح بعد بيتعمل منه panel جديد).
 * staff=true يعرض شارة منشور/مسودة (للمعيد) — الطالب مش بيشوفها.
 */
@Component({
  selector: 'app-week-detail',
  imports: [TranslatePipe],
  templateUrl: './week-detail.component.html',
  styleUrl: './week-detail.component.css',
})
export class WeekDetailComponent implements OnInit {
  readonly sectionId = input.required<string>();
  readonly weekNumber = input.required<number>();
  readonly staff = input(false);

  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly detail = signal<WeekDetailDto | null>(null);

  ngOnInit() {
    this.api.weekContent(this.sectionId(), this.weekNumber()).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  /** مفاتيح ترجمة نوع المورد — نفس مفاتيح صفحة المحتوى. */
  resourceTypeKey(t: number): string {
    switch (t) {
      case 1: return 'curriculum.pdf';
      case 2: return 'curriculum.slides';
      case 3: return 'curriculum.video';
      case 4: return 'curriculum.link';
      default: return 'curriculum.other';
    }
  }
}
