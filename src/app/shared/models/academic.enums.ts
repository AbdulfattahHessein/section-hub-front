/**
 * Mirrors Domain/Modules/Academic TermType.
 *
 * Lives here because it reaches beyond the academic feature: the app shell's term
 * picker and the shared term-type pipe both label it.
 */
export enum TermType {
  Fall = 1,
  Spring = 2,
  Summer = 3,
}
