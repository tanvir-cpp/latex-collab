import { useId, type ComponentProps } from "react";

interface SelectFieldProps extends ComponentProps<"select"> {
  label: string;
  isLabelHidden?: boolean;
}

export function SelectField({
  label,
  isLabelHidden = false,
  className = "",
  children,
  ...props
}: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={isLabelHidden ? "sr-only" : "text-sm font-medium"}
      >
        {label}
      </label>
      <select
        id={id}
        className={`h-10 rounded-md border border-line bg-surface px-2 text-sm ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
