import Image from "next/image";
import { brandAssets, type BrandLogoVariant } from "@/lib/brand";

type Props = {
  variant?: BrandLogoVariant;
  className?: string;
  priority?: boolean;
};

export function BrandLogo({
  variant = "full",
  className = "",
  priority = false,
}: Props) {
  const asset = brandAssets[variant];

  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      className={`h-auto w-auto object-contain ${className}`}
      sizes={variant === "mark" ? "80px" : "(max-width: 640px) 160px, 220px"}
    />
  );
}