export function formatSom(value: number): string {
  return `${value.toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
}
