"use client";

import { Icon } from "@/components/ui/Icon";
import { Stars } from "./Stars";
import { Video } from "./Video";

export function Reviews({ list }) {
  return (
    <div className="rv">
      {list.slice(0, 6).map((review) => (
        <figure key={review.id}>
          {review.stars > 0 && (
            <div>
              <Stars value={review.stars} />
              <span className="vh">{review.stars} out of 5</span>
            </div>
          )}
          {review.video && (
            <Video url={review.video} className="vid" label={`Play ${review.name}’s video`}>
              <i>
                <Icon name="play" />
              </i>
              Play video
            </Video>
          )}
          {review.words && <blockquote>“{review.words}”</blockquote>}
          <figcaption>
            <span className="ini" aria-hidden="true">
              {review.name[0]}
            </span>
            <span>
              {review.name}
              {review.verified && <small>Verified booking</small>}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
