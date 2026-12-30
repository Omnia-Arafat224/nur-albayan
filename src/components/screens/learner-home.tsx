"use client";

import Link from "@/components/app/link";

import { SaveCard } from "@/components/app/account";
import { useT } from "@/components/app/app-data";
import { Select } from "@/components/book/controls";
import { SiteFooter } from "@/components/app/site-footer";
import { Clay } from "@/components/book/clay";
import { useDevice, writeDevice } from "@/modules/progress/store";

import { ReviewBand, type Home } from "./home-parts";
import { GoBar, HomeHero } from "./home-top";
import { Journey } from "./journey-path";

/**
 * A learner's home (the Main board): the page to go on from in a big card, help to start (the placement test) and to
 * keep the progress (an account), a page to open by its number, and the book as a journey of stations, one per
 * stage; a station shows its pages under the path.
 */
export function LearnerHome({ home }: { home: Home }) {
  const t = useT();
  const device = useDevice();
  const { me, started, signedIn } = home;
  // The readers on this device, to switch between.
  const readers = device.profiles.map((p) => ({ value: p.id, label: p.name }));

  return (
    <main className="nb-page nb-cards-home nb-home">
      <h1 className="nb-sr-only">{t("cards.title")}</h1>
      <div className="nb-home-top">
        <HomeHero home={home} />

        <div className="nb-home-side">
          {!started && (
            <section className="nb-card nb-side-card" aria-labelledby="nb-side-place">
              <span className="nb-side-icon" aria-hidden="true">
                <Clay name="rocket" width={68} />
              </span>
              <span className="nb-side-text">
                <h2 id="nb-side-place" className="nb-h3 nb-m0">
                  {me?.placement ? t("placement.suggest", { page: me.placement.start }) : t("home.placeTitle")}
                </h2>
                <span className="nb-muted nb-small">{me?.placement ? t("placement.only") : t("home.placeText")}</span>
                <Link href={t.href("/placement")} className="nb-btn nb-btn-blue nb-w-auto">
                  {me?.placement ? t("placement.retake") : t("placement.take")}
                </Link>
              </span>
            </section>
          )}
          {!signedIn && <SaveCard />}
          {readers.length > 1 && me && (
            <section className="nb-card nb-side-card">
              <Select
                label={t("cards.reader")}
                value={me.id}
                options={readers}
                onChange={(id) => writeDevice({ ...device, activeId: id })}
              />
            </section>
          )}
        </div>
      </div>

      <GoBar home={home} />

      <ReviewBand home={home} />

      <Journey home={home} />
      <SiteFooter />
    </main>
  );
}
