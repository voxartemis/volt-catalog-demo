"use client";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type FormEvent,
} from "react";
import {
  Zap,
  SlidersHorizontal,
  Search,
  X,
  Check,
  CheckCircle2,
  Phone,
  Mail,
  ShieldCheck,
  Menu,
  Bell,
  Inbox,
  RefreshCw,
  Trash2,
  ExternalLink,
  CodeXml as Github,
  ChevronDown,
  Clock3,
  Volume2,
  Gauge,
  FileText,
  Monitor,
  Database,
  CircleHelp,
  LoaderCircle,
} from "lucide-react";
import { sourceUrl, sourceLabel, repositoryUrl } from "../lib/project";
import { products, getProduct } from "../lib/products.mjs";
import { DEMO_CLIENTS, validateLead } from "../lib/lead-validation.mjs";

type Product = (typeof products)[number];
type Lead = {
  id: string;
  product: string;
  kind: string;
  name: string;
  contact: string;
  createdAt: number;
};
type Notice = {
  id: string;
  leadId: string;
  subject: string;
  body: string;
  createdAt: number;
};
type Journal = { leads: Lead[]; notifications: Notice[] };
type Modal = {
  product: Product;
  kind: "details" | "quote" | "callback";
} | null;
const money = (n: number) => new Intl.NumberFormat("ru-RU").format(n);
const time = (n: number) =>
  new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(n);
const SOURCE = sourceUrl;
let initialSession: Promise<Journal> | null = null;
function api(): Promise<Journal>;
function api(method: "POST", body: unknown): Promise<{ id: string }>;
function api(method: "DELETE"): Promise<{ ok: boolean }>;
async function api(method = "GET", body?: unknown) {
  const res = await fetch("/api/leads", {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as Journal & {
    error?: string;
    id: string;
    ok: boolean;
  };
  if (!res.ok)
    throw new Error(
      data.error || "Не удалось выполнить запрос. Попробуйте снова.",
    );
  return data;
}
function Brand() {
  return (
    <span className="brand">
      <span className="brand-symbol">
        <Zap size={23} fill="currentColor" strokeWidth={1.5} />
      </span>
      ВОЛЬТ
      <span className="brand-divider" />
      <span className="brand-caption">
        СИЛА В КАЖДОМ
        <br />
        КИЛОВАТТЕ
      </span>
    </span>
  );
}

export default function CatalogApp() {
  const [view, setView] = useState("catalog");
  const [menu, setMenu] = useState(false);
  const [power, setPower] = useState("all"),
    [enclosure, setEnclosure] = useState("all"),
    [search, setSearch] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [journal, setJournal] = useState<Journal>({
    leads: [],
    notifications: [],
  });
  const [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("leads"),
    [clearConfirm, setClearConfirm] = useState(false),
    [clearing, setClearing] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setJournal(await api());
      setSessionReady(true);
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const promise = (initialSession ||= api());
    promise
      .then((data) => {
        setJournal(data);
        setSessionReady(true);
      })
      .catch((e) => {
        setLoadError(e.message);
        initialSession = null;
      })
      .finally(() => setLoading(false));
    const onHash = () => {
      setView(location.hash === "#journal" ? "journal" : "catalog");
      setMenu(false);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const navigate = (next: string) => {
    setView(next);
    setMenu(false);
    location.hash = next === "journal" ? "journal" : "catalog";
    if (next === "journal") {
      void refresh();
      window.scrollTo({ top: 0 });
    }
  };
  const open = (product: Product, kind: NonNullable<Modal>["kind"]) =>
    setModal({ product, kind });
  const filtered = products.filter(
    (p) =>
      (power === "all" ||
        (power === "small"
          ? p.power <= 50
          : power === "medium"
            ? p.power > 50 && p.power <= 150
            : p.power > 150)) &&
      (enclosure === "all" || p.enclosure === enclosure) &&
      `${p.model} ${p.power} ${p.use}`
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const reset = () => {
    setPower("all");
    setEnclosure("all");
    setSearch("");
  };
  async function clear() {
    setClearing(true);
    setLoadError("");
    try {
      await api("DELETE");
      setJournal({ leads: [], notifications: [] });
      setClearConfirm(false);
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setClearing(false);
    }
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к содержимому
      </a>
      <div className="demo-bar">
        <div className="container">
          <span>
            <span className="demo-pill">ДЕМО</span> Каталог с работающим приемом
            заявок
          </span>
          <a href="#how" onClick={() => setView("catalog")}>
            Как попробовать <CircleHelp size={14} />
          </a>
        </div>
      </div>
      <header className="header">
        <div className="container nav">
          <a
            href="#"
            className="logo-link"
            aria-label="ВОЛЬТ — на главную"
            onClick={() => {
              setView("catalog");
              window.scrollTo({ top: 0 });
            }}
          >
            <Brand />
          </a>
          <nav
            className={menu ? "nav-links open" : "nav-links"}
            aria-label="Основная навигация"
          >
            <a
              href="#catalog"
              onClick={() => navigate("catalog")}
              className={view === "catalog" ? "active" : ""}
            >
              Каталог оборудования
            </a>
            <a
              href="#how"
              onClick={() => {
                setView("catalog");
                setMenu(false);
              }}
            >
              О демо
            </a>
            <a
              href={SOURCE}
              target="_blank"
              rel="noreferrer"
              className="source-link"
            >
              <Github size={17} /> Исходный код
            </a>
          </nav>
          <button
            className={`journal-button ${view === "journal" ? "selected" : ""}`}
            onClick={() => navigate("journal")}
          >
            <Inbox size={18} />
            <span>Заявки</span>
            <span className="count">{journal.leads.length}</span>
          </button>
          <button
            className="mobile-menu icon-button"
            aria-label={menu ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main">
        {view === "catalog" ? (
          <>
            <section className="hero container" aria-labelledby="hero-title">
              <div className="hero-copy">
                <span className="eyebrow">
                  <span className="tiny-line" />
                  ДИЗЕЛЬНЫЕ ЭЛЕКТРОСТАНЦИИ
                </span>
                <h1 id="hero-title">
                  Ваше дело.
                  <br />
                  Наша <span>энергия.</span>
                </h1>
                <p>
                  Когда работа не может ждать.
                  <br />
                  Оборудование для уверенного старта
                  <br className="desktop-break" /> и бесперебойного движения
                  вперед.
                </p>
                <a className="button primary hero-cta" href="#catalog">
                  <SlidersHorizontal size={18} /> Подобрать генератор
                </a>
                <div className="hero-note">
                  <ShieldCheck size={17} />
                  <span>От малого бизнеса до производства</span>
                </div>
              </div>
              <div className="hero-visual">
                <div className="hero-grid" />
                <span className="visual-label">VOLT / BUSINESS SERIES</span>
                <div className="power-mark">
                  50<span>кВт</span>
                </div>
                <img
                  className="hero-machine"
                  src="/equipment/business.svg"
                  alt="Демонстрационная электростанция VOLT D50 в защитном кожухе"
                />
                <div className="hero-caption">
                  <span>
                    <b>VOLT D50</b>
                    <small>Энергия вашего бизнеса</small>
                  </span>
                  <button
                    aria-label="Подробнее о VOLT D50"
                    className="round-button"
                    onClick={() => open(products[1], "details")}
                  >
                    <span>+</span>
                  </button>
                </div>
                <span className="visual-footnote">
                  Иллюстрация демонстрационной модели
                </span>
              </div>
            </section>
            <div className="container benefit-strip">
              <div>
                <Zap />
                <span>
                  <b>20–300 кВт</b>
                  <small>Под разные задачи</small>
                </span>
              </div>
              <div>
                <Volume2 />
                <span>
                  <b>Три исполнения</b>
                  <small>Кожух, рама, контейнер</small>
                </span>
              </div>
              <div>
                <FileText />
                <span>
                  <b>Предложение по модели</b>
                  <small>Заявка прямо из каталога</small>
                </span>
              </div>
            </div>
            <section
              className="catalog container"
              id="catalog"
              aria-labelledby="catalog-title"
            >
              <div className="section-heading">
                <div>
                  <span className="eyebrow">ПОДБЕРИТЕ СВОЮ МОЩНОСТЬ</span>
                  <h2 id="catalog-title">
                    Каталог оборудования
                    <span className="total-badge">6 моделей</span>
                  </h2>
                </div>
                <span className="catalog-note">
                  Демонстрационные модели и цены
                </span>
              </div>
              <div className="filter-toolbar">
                <div
                  className="power-tabs"
                  role="group"
                  aria-label="Мощность генератора"
                >
                  {[
                    ["all", "Все мощности"],
                    ["small", "20–50 кВт"],
                    ["medium", "100–150 кВт"],
                    ["large", "200–300 кВт"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      aria-pressed={power === value}
                      onClick={() => setPower(value)}
                      className={power === value ? "chosen" : ""}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="filter-fields">
                  <label className="select-wrap">
                    <span className="sr-only">Исполнение</span>
                    <select
                      value={enclosure}
                      onChange={(e) => setEnclosure(e.target.value)}
                    >
                      <option value="all">Все исполнения</option>
                      <option>Кожух</option>
                      <option>Открытая рама</option>
                      <option>Контейнер</option>
                    </select>
                    <ChevronDown size={16} />
                  </label>
                  <label className="search-wrap">
                    <Search size={17} />
                    <input
                      aria-label="Поиск модели"
                      placeholder="Поиск модели"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <button
                        aria-label="Очистить поиск"
                        onClick={() => setSearch("")}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </label>
                </div>
              </div>
              <div className="results-line" aria-live="polite">
                <span>Найдено: {filtered.length}</span>
                {(power !== "all" || enclosure !== "all" || search) && (
                  <button onClick={reset}>
                    Сбросить фильтры <X size={13} />
                  </button>
                )}
              </div>
              <div className="product-grid">
                {filtered.map((p) => (
                  <article className="product-card" key={p.id}>
                    <button
                      className="product-image"
                      aria-label={`Характеристики ${p.model}`}
                      onClick={() => open(p, "details")}
                    >
                      <span
                        className={`product-tag ${p.id === "v50" ? "green" : ""}`}
                      >
                        {p.tag || p.series}
                      </span>
                      <img
                        src={p.image}
                        alt={`${p.model}, ${p.enclosure.toLowerCase()}`}
                        loading="lazy"
                      />
                      <span className="image-plus">+</span>
                    </button>
                    <div className="product-content">
                      <div className="product-title">
                        <div>
                          <span className="product-series">{p.series}</span>
                          <h3>
                            <button onClick={() => open(p, "details")}>
                              {p.model}
                            </button>
                          </h3>
                        </div>
                        <span className="product-power">
                          {p.power}
                          <small>кВт</small>
                        </span>
                      </div>
                      <p className="product-use">{p.use}</p>
                      <div className="product-specs">
                        <span>
                          <Gauge size={14} />
                          400 В
                        </span>
                        <span>
                          <Volume2 size={14} />
                          {p.noise} дБ
                        </span>
                        <span>{p.enclosure}</span>
                      </div>
                      <div className="price-line">
                        <span>
                          от <b>{money(p.price)} ₽</b>
                        </span>
                        <span>Демо-цена</span>
                      </div>
                      <button
                        className="button card-cta"
                        onClick={() => open(p, "quote")}
                      >
                        Получить предложение
                      </button>
                      <button
                        className="callback-button"
                        onClick={() => open(p, "callback")}
                      >
                        <Phone size={14} /> Заказать звонок
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {!filtered.length && (
                <div className="empty-results">
                  <Search size={32} />
                  <h3>Такой модели пока нет</h3>
                  <p>Попробуйте другую мощность или сбросьте фильтры.</p>
                  <button className="button secondary" onClick={reset}>
                    Показать все модели
                  </button>
                </div>
              )}
            </section>
            <section className="how-section" id="how">
              <div className="container how-layout">
                <div>
                  <span className="eyebrow">МОЖНО ПРОВЕРИТЬ САМОМУ</span>
                  <h2>
                    От карточки товара
                    <br />
                    до заявки.
                    <br />
                    <span>Всё работает.</span>
                  </h2>
                  <p>
                    Это самостоятельный проект для портфолио.
                    <br />
                    Выберите генератор и пройдите путь клиента
                    <br />
                    за одну минуту.
                  </p>
                  <a
                    href={SOURCE}
                    className="button source-button"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Github size={18} /> {sourceLabel}{" "}
                    <ExternalLink size={14} />
                  </a>
                </div>
                <div className="steps">
                  <div>
                    <span className="step-icon">
                      <Monitor />
                    </span>
                    <div>
                      <h3>Выберите оборудование</h3>
                      <p>
                        Отфильтруйте модели и откройте форму
                        <br />
                        предложения или обратного звонка.
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="step-icon">
                      <FileText />
                    </span>
                    <div>
                      <h3>Отправьте тестовую заявку</h3>
                      <p>
                        Модель подставится сама. Тестовые контакты
                        <br />
                        можно заполнить одной кнопкой.
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="step-icon">
                      <Inbox />
                    </span>
                    <div>
                      <h3>Проверьте результат</h3>
                      <p>
                        В разделе «Заявки» появятся обращение
                        <br />и уведомление в демо-кабинет.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section
            className="journal container"
            aria-labelledby="journal-title"
          >
            <div className="breadcrumb">
              <button onClick={() => navigate("catalog")}>Каталог</button>
              <span>/</span>
              <span>Демо-кабинет</span>
            </div>
            <div className="journal-heading">
              <div>
                <span className="eyebrow">ПО ДРУГУЮ СТОРОНУ ФОРМЫ</span>
                <h1 id="journal-title">Ваши заявки</h1>
                <p>Обращения из текущей демо-сессии. Сохраняются на сервере.</p>
              </div>
              <button
                className="button secondary"
                onClick={refresh}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? "spin" : ""} />
                Обновить
              </button>
            </div>
            <div className="journal-info">
              <ShieldCheck size={19} />
              <span>
                Этот журнал виден только в вашем браузере. Тестовые данные
                доступны 24 часа; просроченные записи удаляются при следующем
                обращении к сервису.
              </span>
            </div>
            <div className="journal-tabs">
              <div role="tablist" aria-label="Раздел журнала">
                <button
                  role="tab"
                  aria-selected={tab === "leads"}
                  onClick={() => setTab("leads")}
                  className={tab === "leads" ? "active" : ""}
                >
                  <FileText size={17} /> Заявки{" "}
                  <span>{journal.leads.length}</span>
                </button>
                <button
                  role="tab"
                  aria-selected={tab === "notices"}
                  onClick={() => setTab("notices")}
                  className={tab === "notices" ? "active" : ""}
                >
                  <Bell size={17} /> Уведомления{" "}
                  <span>{journal.notifications.length}</span>
                </button>
              </div>
              {journal.leads.length > 0 && (
                <button
                  className="clear-button"
                  onClick={() => setClearConfirm(true)}
                >
                  <Trash2 size={15} />
                  Очистить
                </button>
              )}
            </div>
            {clearConfirm && (
              <div className="confirm-clear">
                <span>Удалить заявки и уведомления этой сессии?</span>
                <button
                  className="button danger"
                  onClick={clear}
                  disabled={clearing}
                >
                  {clearing ? "Удаляем…" : "Удалить"}
                </button>
                <button
                  className="button secondary"
                  disabled={clearing}
                  onClick={() => setClearConfirm(false)}
                >
                  Отмена
                </button>
              </div>
            )}
            {loadError && (
              <p className="error-message" role="alert">
                {loadError}
              </p>
            )}
            {loading && !journal.leads.length ? (
              <div className="journal-empty">
                <LoaderCircle className="spin" />
                <p>Загружаем заявки…</p>
              </div>
            ) : !journal.leads.length ? (
              <div className="journal-empty">
                <span className="empty-icon">
                  <Inbox size={35} />
                </span>
                <h2>Здесь появится первая заявка</h2>
                <p>
                  Выберите модель в каталоге и отправьте тестовое обращение.
                  <br />
                  Мы сохраним его вместе с уведомлением.
                </p>
                <button
                  className="button primary"
                  onClick={() => navigate("catalog")}
                >
                  Открыть каталог
                </button>
              </div>
            ) : tab === "leads" ? (
              <div className="lead-list">
                {journal.leads.map((lead) => {
                  const p = getProduct(lead.product);
                  return (
                    <article className="lead-row" key={lead.id}>
                      <div className="lead-thumbnail">
                        <img src={p?.image} alt="" />
                      </div>
                      <div className="lead-main">
                        <span className="lead-reference">
                          № {lead.id.slice(0, 8).toUpperCase()} ·{" "}
                          {time(lead.createdAt)}
                        </span>
                        <h3>
                          {p?.model} <span>{p?.power} кВт</span>
                        </h3>
                        <p>
                          {lead.kind === "quote"
                            ? "Запрос предложения"
                            : "Обратный звонок"}
                        </p>
                      </div>
                      <div className="lead-contact">
                        <b>{lead.name}</b>
                        <span>{lead.contact}</span>
                      </div>
                      <span className="saved-status">
                        <CheckCircle2 size={16} />
                        Сохранена
                      </span>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="notice-list">
                <p className="notice-description">
                  Встроенный канал уведомлений. Внешняя почта и Telegram в этой
                  демонстрации не подключены.
                </p>
                {journal.notifications.map((n) => (
                  <article className="notice-card" key={n.id}>
                    <span className="notice-icon">
                      <Bell size={21} />
                    </span>
                    <div>
                      <div className="notice-heading">
                        <h3>{n.subject}</h3>
                        <span>{time(n.createdAt)}</span>
                      </div>
                      <p>{n.body}</p>
                      <span className="saved-status">
                        <Check size={14} />
                        Доставлено в демо-кабинет
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
      <footer>
        <div className="container footer-top">
          <a href="#" className="logo-link" onClick={() => setView("catalog")}>
            <Brand />
          </a>
          <p>Энергия начинается с правильного выбора.</p>
          <a href={SOURCE} target="_blank" rel="noreferrer">
            <Github size={17} /> {repositoryUrl ? "GitHub" : "Исходники"}{" "}
            <ExternalLink size={13} />
          </a>
        </div>
        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} ВОЛЬТ · Демонстрационный проект
          </span>
          <span>
            Модели, характеристики и цены вымышлены. Продажи не ведутся.
          </span>
        </div>
      </footer>
      {modal && (
        <ProductDialog
          key={`${modal.product.id}-${modal.kind}`}
          modal={modal}
          close={() => setModal(null)}
          open={open}
          sessionReady={sessionReady}
          retrySession={refresh}
          onSaved={refresh}
          onJournal={() => {
            setModal(null);
            navigate("journal");
          }}
        />
      )}
    </>
  );
}
function ProductDialog({
  modal,
  close,
  open,
  sessionReady,
  retrySession,
  onSaved,
  onJournal,
}: {
  modal: NonNullable<Modal>;
  close: () => void;
  open: (p: Product, kind: NonNullable<Modal>["kind"]) => void;
  sessionReady: boolean;
  retrySession: () => Promise<void>;
  onSaved: () => Promise<void>;
  onJournal: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    p = modal.product;
  const [name, setName] = useState(""),
    [contact, setContact] = useState(""),
    [consent, setConsent] = useState(false),
    [error, setError] = useState("");
  const [sending, setSending] = useState(false),
    [success, setSuccess] = useState("");
  const sendingRef = useRef(false),
    key = useRef("");
  useEffect(() => {
    key.current = crypto.randomUUID();
    ref.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  const quote = modal.kind === "quote";
  const fill = () => {
    setName("Алексей");
    setContact(quote ? "demo@example.com" : "+7 (000) 000-00-00");
    setError("");
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sendingRef.current) return;
    const body = {
      productId: p.id,
      kind: modal.kind,
      name,
      contact,
      consent,
      requestKey: key.current,
    };
    const result = validateLead(body);
    if (!result.ok) {
      setError(result.error || "Проверьте поля.");
      return;
    }
    if (!sessionReady) {
      setError(
        "Не удалось подготовить сессию. Нажмите «Повторить подключение».",
      );
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setError("");
    try {
      const data = await api("POST", body);
      setSuccess(data.id);
      void onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className={`product-dialog ${modal.kind === "details" ? "details-dialog" : ""}`}
      onCancel={(e) => {
        if (sending) e.preventDefault();
        else close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) close();
      }}
      aria-labelledby="dialog-title"
    >
      <button
        className="dialog-close icon-button"
        aria-label="Закрыть окно"
        disabled={sending}
        onClick={close}
      >
        <X size={22} />
      </button>
      {success ? (
        <div className="success-view">
          <span className="success-icon">
            <Check size={34} />
          </span>
          <span className="eyebrow">ВСЁ ПОЛУЧИЛОСЬ</span>
          <h2 id="dialog-title">Заявка сохранена</h2>
          <p>
            Обращение по <b>{p.model}</b> и уведомление
            <br />
            уже в вашем демо-кабинете.
          </p>
          <div className="success-id">
            № {success.slice(0, 8).toUpperCase()}
          </div>
          <button className="button primary" onClick={onJournal}>
            <Inbox size={18} /> Посмотреть заявку
          </button>
          <button className="text-button" onClick={close}>
            Вернуться к каталогу
          </button>
        </div>
      ) : modal.kind === "details" ? (
        <>
          <div className="detail-visual">
            <span className="eyebrow">{p.series} SERIES</span>
            <img src={p.image} alt={p.model} />
          </div>
          <div className="dialog-content">
            <span className="eyebrow">ДИЗЕЛЬНАЯ ЭЛЕКТРОСТАНЦИЯ</span>
            <h2 id="dialog-title">{p.model}</h2>
            <p className="dialog-subtitle">{p.use}</p>
            <dl className="detail-specs">
              <div>
                <dt>Номинальная мощность</dt>
                <dd>{p.power} кВт</dd>
              </div>
              <div>
                <dt>Напряжение</dt>
                <dd>400 В / 3 фазы</dd>
              </div>
              <div>
                <dt>Исполнение</dt>
                <dd>{p.enclosure}</dd>
              </div>
              <div>
                <dt>Уровень шума</dt>
                <dd>{p.noise} дБ</dd>
              </div>
              <div>
                <dt>Работа на одном баке</dt>
                <dd>до {p.hours} часов</dd>
              </div>
            </dl>
            <div className="detail-price">
              от <b>{money(p.price)} ₽</b>
              <small>Вымышленные характеристики и цена для демонстрации</small>
            </div>
            <button
              className="button primary full"
              onClick={() => open(p, "quote")}
            >
              Получить предложение
            </button>
            <button
              className="callback-button"
              onClick={() => open(p, "callback")}
            >
              <Phone size={14} /> Заказать звонок
            </button>
          </div>
        </>
      ) : (
        <div className="dialog-content">
          <span className="eyebrow">
            {quote ? "СЛЕДУЮЩИЙ ШАГ" : "ОБРАТНЫЙ ЗВОНОК"}
          </span>
          <h2 id="dialog-title">
            {quote ? "Получить предложение" : "Обсудим вашу задачу"}
          </h2>
          <p className="dialog-subtitle">
            {quote
              ? "Выбранная модель уже в заявке."
              : "Модель и тестовый номер попадут в заявку."}
          </p>
          <div className="selected-product">
            <img src={p.image} alt="" />
            <div>
              <b>{p.model}</b>
              <span>
                {p.power} кВт · {p.enclosure}
              </span>
            </div>
            <span>{money(p.price)} ₽</span>
          </div>
          <div className="form-demo-note">
            <ShieldCheck size={17} />
            <p>
              Это демо. Используйте только тестовые контакты — мы никому не
              позвоним и не напишем.
            </p>
          </div>
          <form onSubmit={submit} noValidate>
            <button
              type="button"
              className="fill-button"
              onClick={fill}
              disabled={sending}
            >
              <Zap size={15} />
              Заполнить тестовыми данными
            </button>
            <label className="field-label" htmlFor="client-name">
              Тестовый клиент
            </label>
            <div className="select-wrap form-select">
              <select
                id="client-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={sending}
                required
              >
                <option value="">Выберите имя</option>
                {DEMO_CLIENTS.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <ChevronDown size={17} />
            </div>
            <label className="field-label" htmlFor="client-contact">
              {quote ? "Тестовая почта" : "Тестовый телефон"}
            </label>
            <div className="form-input">
              {quote ? <Mail size={17} /> : <Phone size={17} />}
              <input
                id="client-contact"
                type={quote ? "email" : "tel"}
                autoComplete="off"
                placeholder={quote ? "demo@example.com" : "+7 (000) 000-00-00"}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                disabled={sending}
                aria-describedby={error ? "form-error" : "contact-hint"}
                required
                maxLength={70}
              />
            </div>
            <small className="contact-hint" id="contact-hint">
              {quote
                ? "В демо принимается только demo@example.com"
                : "В демо принимается только +7 (000) 000-00-00"}
            </small>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                disabled={sending}
              />
              <span>
                Отправляю тестовые данные и понимаю, что это демонстрация.
              </span>
            </label>
            {error && (
              <p className="error-message" id="form-error" role="alert">
                {error}
              </p>
            )}
            {!sessionReady && (
              <button
                type="button"
                className="text-button"
                onClick={retrySession}
              >
                Повторить подключение
              </button>
            )}
            <button
              type="submit"
              className="button primary full"
              disabled={sending || !sessionReady}
            >
              {sending ? (
                <>
                  <LoaderCircle size={18} className="spin" />
                  Сохраняем заявку…
                </>
              ) : (
                "Отправить заявку"
              )}
            </button>
            <p className="form-footnote">
              <Database size={13} /> Сохранение на сервере · Уведомление в
              демо-кабинет
            </p>
          </form>
        </div>
      )}
    </dialog>
  );
}
