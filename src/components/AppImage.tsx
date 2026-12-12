import React, { useState } from "react";
import { Image, type ImageProps, type ImageSourcePropType } from "react-native";
import { resolveImageSource } from "@/assets/salonImages";

export interface AppImageProps extends Omit<ImageProps, "source"> {
  uri?: string | null;
  fallbackSource?: ImageSourcePropType;
}

/**
 * Image wrapper that resolves local/relative media URLs and falls back cleanly
 * if a remote placeholder image fails to load.
 */
export function AppImage({ uri, fallbackSource, onError, ...rest }: AppImageProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const normalizedUri = uri?.trim() || null;
  const resolved = normalizedUri && failedUri !== normalizedUri ? resolveImageSource(normalizedUri) : undefined;
  const effectiveSource = resolved ?? fallbackSource;

  if (!effectiveSource) {
    return null;
  }

  return (
    <Image
      {...rest}
      source={effectiveSource}
      onError={(event) => {
        if (normalizedUri && failedUri !== normalizedUri) {
          setFailedUri(normalizedUri);
        }
        onError?.(event);
      }}
    />
  );
}
