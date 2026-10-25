/**
 * Mirrors Domain/Modules/Curriculum ResourceType.
 *
 * Lives here because the curriculum list and dashboard detail map it to
 * translation keys wherever a resource is shown.
 */
export enum ResourceType {
  Pdf = 1,
  Slides = 2,
  Video = 3,
  Link = 4,
  Other = 5,
}
