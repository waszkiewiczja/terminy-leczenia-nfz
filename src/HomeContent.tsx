import { useT } from "./lang/LangContext";

export const HomeContent = ({
  fixedServiceName,
  howTitle,
  dataTitle,
}: {
  fixedServiceName?: string;
  howTitle?: string;
  dataTitle?: string;
}) => {
  const t = useT();

  return (
    <section className="home-content">
      <article>
        <h2>{howTitle ?? t.homeHowTitle}</h2>
        <ol>
          {t.homeHowSteps.map((step, index) => (
            <li key={step}>
              {fixedServiceName && index === 1
                ? `Świadczenie „${fixedServiceName}” jest już wybrane.`
                : step}
            </li>
          ))}
        </ol>
      </article>
      <article>
        <h2>{t.homeCaseTitle}</h2>
        {t.homeCaseParagraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </article>
      <article>
        <h2>{dataTitle ?? t.homeDataTitle}</h2>
        {t.homeDataParagraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </article>
    </section>
  );
};
