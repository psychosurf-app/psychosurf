import TopBar from '../components/TopBar.jsx';

// Documents of the site (I-66). The pages themselves are in public-site/.
const DOCS = [
  ['/terms', 'Пользовательское соглашение'],
  ['/privacy', 'Политика конфиденциальности'],
  ['/consent', 'Согласие на обработку данных'],
  ['/contacts', 'Цена и контакты'],
];

export default function Documents({ onBack }) {
  return (
    <main className="screen settings">
      <TopBar onBack={onBack} />
      <h1 className="page-title">Документы</h1>
      {DOCS.map(([href, title]) => (
        <a key={href} className="article-card settings-row" href={href} target="_blank" rel="noreferrer">
          <span className="article-card-title">{title}</span>
          <span className="row-arrow" aria-hidden="true">›</span>
        </a>
      ))}
    </main>
  );
}
