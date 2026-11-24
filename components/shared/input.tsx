"use client";

import { Input as HeroInput, type InputProps } from "@heroui/react";

const inputStyles = [
  "[--field-background:var(--color-gray-50)]",
  "[--field-hover:var(--color-gray-50)]",
  "[--field-focus:var(--white)]",
  "[--border-width-field:1px]",
  "[--field-border:var(--color-gray-200)]",
  "[--field-border-hover:var(--color-gray-300)]",
  "[--field-border-focus:var(--focus)]",
].join(" ");

export function Input({ className, ...props }: InputProps) {
  return (
    <HeroInput
      {...props}
      className={(state) => {
        const customStyles =
          typeof className === "function" ? className(state) : className;

        return [inputStyles, customStyles].filter(Boolean).join(" ");
      }}
    />
  );
}
