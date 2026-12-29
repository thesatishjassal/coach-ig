"use client";

import { Picture } from "@/components/ui/Picture";
import { initials } from "@/lib/text";
import { usePublicPage } from "../PublicPageProvider";

/** The coach's photo, or their initials. */
export function Face() {
  const { view } = usePublicPage();
  const { photo, photoPosition } = view.page;
  return (
    <span className="ava">
      {photo ? (
        <Picture src={photo} alt="" style={{ objectPosition: `${photoPosition} 20%` }} />
      ) : (
        initials(view.name)
      )}
    </span>
  );
}
