import { htmlLang, type Locale } from '@/lib/i18n/config';
import ImpressionTimeline from './ImpressionTimeline';
import {
  RecallCalibration,
  RecallCandidates,
  RecallOutcomes,
  RecallTraining,
} from './RecallFigures';

const figures =
  /(<p>\{\{(?:impression-timeline|recall-candidates|recall-training|recall-calibration|recall-outcomes)\}\}<\/p>)/;

export default function PostBody({
  html,
  locale,
  preview = false,
}: {
  html: string;
  /** Language of the article text; embedded figures render in the same language. */
  locale: Locale;
  preview?: boolean;
}) {
  // Only standalone paragraphs in sanitized Markdown can mount these figures.
  const sections = html.split(figures);
  const impressionMarker = '<p>{{impression-timeline}}</p>';
  const firstImpression = sections.indexOf(impressionMarker);

  // lang matters in the admin preview, where the source text can differ from the page language.
  return (
    <div lang={htmlLang[locale]}>
      {sections.map((section, index) => {
        switch (section) {
          case impressionMarker:
            return (
              <ImpressionTimeline
                key={index}
                locale={locale}
                anchor={!preview && index === firstImpression}
              />
            );
          case '<p>{{recall-candidates}}</p>':
            return <RecallCandidates key={index} locale={locale} />;
          case '<p>{{recall-training}}</p>':
            return <RecallTraining key={index} locale={locale} />;
          case '<p>{{recall-calibration}}</p>':
            return <RecallCalibration key={index} locale={locale} />;
          case '<p>{{recall-outcomes}}</p>':
            return <RecallOutcomes key={index} locale={locale} />;
          default:
            return section ? (
              <div
                key={index}
                className="prose"
                dangerouslySetInnerHTML={{ __html: section }}
              />
            ) : null;
        }
      })}
    </div>
  );
}
