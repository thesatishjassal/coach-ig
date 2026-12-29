"use client";

import { Icon } from "@/components/ui/Icon";
import { Cover } from "../parts/Cover";
import { Video } from "../parts/Video";

export function SessionMedia({ service }) {
  if (service.video) {
    return (
      <Video url={service.video} className="media" label="Play the intro video">
        <Cover service={service} />
        <i>
          <Icon name="play" />
        </i>
      </Video>
    );
  }
  if (!service.image) return null;
  return (
    <div className="media">
      <Cover service={service} />
    </div>
  );
}
