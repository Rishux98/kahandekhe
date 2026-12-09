"use client";

import { useState } from "react";
import { PlayIcon } from "./icons";

/** Shows a thumbnail; the YouTube player only loads on tap (keeps pages fast). */
export function Trailer({ youtubeKey, title }: { youtubeKey: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="player">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
          title={`${title} trailer`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${youtubeKey}/hqdefault.jpg`} alt="" loading="lazy" />
          <button className="pb" aria-label={`Play ${title} trailer`} onClick={() => setPlaying(true)}>
            <PlayIcon size={30} />
          </button>
          <span className="cap">Official trailer · loads on tap</span>
        </>
      )}
    </div>
  );
}
