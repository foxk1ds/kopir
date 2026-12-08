/** Склейка Tailwind-классов без зависимостей (условия + строки). */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}