import type { ComponentProps, ReactNode } from "react";

import { fireEvent, within } from "@testing-library/react";
import { createContext, useContext, useState } from "react";

/**
 * Deterministic composition-level stand-in for the shadcn/Radix Select API.
 * It keeps the controlled `value` / `onValueChange` contract and the trigger ->
 * content -> item flow without Radix portals or pointer-event geometry.
 */
type SelectContextValue = {
  value?: string;
  onValueChange?: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelectContext(component: string): SelectContextValue {
  const context = useContext(SelectContext);

  if (!context) {
    throw new Error(`${component} must be rendered inside Select`);
  }

  return context;
}

type SelectProps = Omit<ComponentProps<"div">, "onChange"> & {
  value?: string;
  onValueChange?: (value: string) => void;
};

export function Select({ value, onValueChange, children, ...props }: SelectProps) {
  const [open, setOpen] = useState(false);

  return (
    <SelectContext.Provider
      value={{
        value,
        onValueChange: (next) => {
          onValueChange?.(next);
          setOpen(false);
        },
        open,
        setOpen,
      }}
    >
      <div data-slot="select" data-value={value} {...props}>
        {children}
      </div>
    </SelectContext.Provider>
  );
}

export function SelectTrigger({ children, ...props }: ComponentProps<"button">) {
  const { open, setOpen } = useSelectContext("SelectTrigger");

  return (
    <button
      type="button"
      data-slot="select-trigger"
      aria-haspopup="listbox"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      {...props}
    >
      {children}
    </button>
  );
}

type SelectValueProps = Omit<ComponentProps<"span">, "children"> & {
  placeholder?: ReactNode;
};

export function SelectValue({ placeholder, ...props }: SelectValueProps) {
  const { value } = useSelectContext("SelectValue");

  const label = value === undefined || value === "__any__" ? placeholder : value;

  return (
    <span data-slot="select-value" {...props}>
      {label}
    </span>
  );
}

type SelectContentProps = Omit<ComponentProps<"div">, "children"> & {
  position?: string;
  children: ReactNode;
};

export function SelectContent({ position, children, ...props }: SelectContentProps) {
  const { open } = useSelectContext("SelectContent");

  return (
    <div data-slot="select-content" data-position={position} hidden={!open} {...props}>
      {children}
    </div>
  );
}

export function SelectGroup({ children, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="select-group" {...props}>
      {children}
    </div>
  );
}

type SelectItemProps = Omit<ComponentProps<"option">, "value" | "onChange"> & {
  value: string;
  children: ReactNode;
};

export function SelectItem({ value, children, ...props }: SelectItemProps) {
  const { value: selectedValue, onValueChange } = useSelectContext("SelectItem");

  return (
    <option
      data-slot="select-item"
      data-value={value}
      aria-selected={selectedValue === value}
      onClick={() => onValueChange?.(value)}
      {...props}
    >
      {children}
    </option>
  );
}

export function SelectLabel({ children, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="select-label" {...props}>
      {children}
    </div>
  );
}

export function SelectSeparator(props: ComponentProps<"div">) {
  return <div data-slot="select-separator" {...props} />;
}

export function SelectScrollUpButton(props: ComponentProps<"div">) {
  return <div data-slot="select-scroll-up-button" {...props} />;
}

export function SelectScrollDownButton(props: ComponentProps<"div">) {
  return <div data-slot="select-scroll-down-button" {...props} />;
}

export function chooseSelectOption(trigger: HTMLElement, optionName: string): void {
  fireEvent.click(trigger);

  const root = trigger.closest('[data-slot="select"]');

  if (!(root instanceof HTMLElement)) {
    throw new Error("Select trigger is not inside a mocked Select root");
  }

  fireEvent.click(within(root).getByRole("option", { name: optionName }));
}
