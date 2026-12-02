"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import type { ComponentProps, MouseEventHandler, ReactNode } from "react";
import { playOutclassSound } from "@/lib/outclass/sound";

const MotionLink = motion.create(Link);
const press = { y: 3 };

type TactileProps = {
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
};

function buttonClass(variant: string, className: string) {
  return `oc-button oc-button--${variant} ${className}`;
}

export function TactileLink({
  children,
  href,
  variant = "primary",
  className = "",
}: TactileProps & { href: string }) {
  return (
    <MotionLink
      href={href}
      className={buttonClass(variant, className)}
      whileTap={variant === "primary" ? press : undefined}
      onClick={variant === "primary" ? () => void playOutclassSound("tap") : undefined}
    >
      {children}
    </MotionLink>
  );
}

type ButtonProps = Pick<ComponentProps<"button">, "type" | "disabled" | "formAction" | "name" | "value">;

export function TactileButton({
  children,
  variant = "primary",
  className = "",
  onClick,
  ...props
}: TactileProps & ButtonProps & { onClick?: MouseEventHandler<HTMLButtonElement> }) {
  return (
    <motion.button
      type="button"
      {...props}
      className={buttonClass(variant, className)}
      whileTap={props.disabled || variant === "secondary" ? undefined : press}
      onClick={(event) => {
        if (variant === "primary") void playOutclassSound("tap");
        onClick?.(event);
      }}
    >
      {children}
    </motion.button>
  );
}
