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
  language,
  preview = false,
}: {
  html: string;
  language: string;
  preview?: boolean;
}) {
  // Only standalone paragraphs in sanitized Markdown can mount these figures.
  const sections = html.split(figures);
  const impressionMarker = '<p>{{impression-timeline}}</p>';
  const firstImpression = sections.indexOf(impressionMarker);

  return (
    <div lang={language}>
      {sections.map((section, index) => {
        switch (section) {
          case impressionMarker:
            return (
              <ImpressionTimeline
                key={index}
                anchor={!preview && index === firstImpression}
              />
            );
          case '<p>{{recall-candidates}}</p>':
            return <RecallCandidates key={index} />;
          case '<p>{{recall-training}}</p>':
            return <RecallTraining key={index} />;
          case '<p>{{recall-calibration}}</p>':
            return <RecallCalibration key={index} />;
          case '<p>{{recall-outcomes}}</p>':
            return <RecallOutcomes key={index} />;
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
