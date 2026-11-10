/** Join CSS class names, skipping falsy values: cn("a", cond && "b") */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

/** Inline style for staggered entrance animations: <div className="animate-in" style={delay(120)}> */
export function delay(ms: number): import("react").CSSProperties {
  return { "--delay": `${ms}ms` } as import("react").CSSProperties;
}
