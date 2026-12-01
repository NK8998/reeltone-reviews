"use client";

import { useState, type ComponentProps } from "react";

const fallback = "/svgs/default-user-icon.svg";

type AvatarProps = Omit<ComponentProps<"img">, "src" | "onError" | "referrerPolicy"> & {
  src?: string | null;
};

export default function Avatar({ src, ...props }: AvatarProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const source = src && src !== failedSource ? src : fallback;

  return (
    <img
      {...props}
      referrerPolicy="no-referrer"
      src={source}
      onError={() => { if (source !== fallback) setFailedSource(source); }}
    />
  );
}
