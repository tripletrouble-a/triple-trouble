import AccountAccess from "@/components/AccountAccess";
import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Бэлгээ нууж, сэжүүр бич",
    description:
      "Нийтийн эзэмшлийн аюулгүй газрыг сонгоод дүүрэг, ерөнхий сэжүүрээ оруул.",
  },
  {
    number: "02",
    title: "Хотын нууцыг хай",
    description:
      "Бусдын сэжүүрийг тайлж, Улаанбаатарын жижиг адал явдалд нэгдээрэй.",
  },
  {
    number: "03",
    title: "Олсноо хуваалц",
    description:
      "Бэлгээ олбол тэмдэглэж, дараагийн хүнд баяр хөөр үлдээгээрэй.",
  },
];

export default function Home() {
  return (
    <main className="landing-page">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </Link>
        <nav className="nav-links" aria-label="Үндсэн цэс">
          <a href="#how-it-works">Төслийн тухай</a>
          <Link className="nav-cta" href="/hunts">
            Эрэл үзэх <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </header>

      <section className="hero landing-hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="live-dot" />
            УЛААНБААТАР ДАХЬ НУУЦ ЭРЭЛ
          </div>
          <h1>
            Хотын хаа нэгтээ
            <br />
            <span>чамайг бэлэг</span>
            <br />
            хүлээж байна.
          </h1>
          <p className="hero-description">
            Triple Trouble бол Улаанбаатарын олон нийтийн аюулгүй газарт нууц
            бэлэг байршуулж, сэжүүрээр нь хайдаг хамтын тоглоом. Хоёр долоо
            хоног тутам шинэ бэлэг, шинэ адал явдал.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/hunts">
              Эрлийн самбар үзэх <span aria-hidden="true">→</span>
            </Link>
            <a className="button button-outline" href="#account">
              Нэгдэх
            </a>
          </div>
          <p className="hero-note">
            <span aria-hidden="true">✳</span>
            Яг хаяг, координат нийтлэхгүй. Зөвхөн нийтийн, аюулгүй газрыг сонгоно.
          </p>
        </div>

        <div className="hero-art" aria-label="Хотын нууц бэлгийн зураглал">
          <span className="mongol-knot-band hero-knot-top" aria-hidden="true" />
          <span className="mongol-knot-band hero-knot-bottom" aria-hidden="true" />
          <span className="hero-scene-index" aria-hidden="true">UB · 01 / 40</span>
          <span className="hero-scene-spark hero-scene-spark-one" aria-hidden="true">✳</span>
          <span className="hero-scene-spark hero-scene-spark-two" aria-hidden="true">✦</span>
          <svg
            aria-hidden="true"
            className="ub-landmarks"
            fill="none"
            viewBox="0 0 600 430"
          >
            <path
              className="landmark-route"
              d="M66 348c58-46 85-22 135-50s87-23 134 8 103 34 191-22"
            />
            <g className="blue-sky-landmark" transform="translate(-28 0)">
              <path d="M57 352V150c0-25 16-43 38-54l39-21v277Z" />
              <path d="M67 350V159c0-17 11-31 27-40l29-16v247" />
              <path d="M59 166h72M58 185h73M58 204h73M58 223h73M58 242h73M58 261h73M58 280h73M58 299h73M58 318h73M58 337h73" />
              <path d="M92 117v231M111 106v242" />
              <path className="landmark-ground" d="M38 352h111" />
              <text x="43" y="370">BLUE SKY</text>
              <text x="43" y="383">УЛААНБААТАР</text>
            </g>
            <g className="shangri-la-landmark" transform="translate(30 0)">
              <path d="M446 350V114h67v236Z" />
              <path d="M439 114h81M447 130h65M447 149h65M447 168h65M447 187h65M447 206h65M447 225h65M447 244h65M447 263h65M447 282h65M447 301h65M447 320h65M447 339h65" />
              <path d="M430 350V253h-39v97M390 268h39M390 284h39M390 300h39M390 316h39M390 332h39" />
              <path d="M459 130v220M476 130v220M494 130v220" />
              <path className="landmark-ground" d="M379 352h151" />
              <text x="410" y="370">SHANGRI-LA</text>
              <text x="410" y="383">УЛААНБААТАР</text>
            </g>
            <circle className="landmark-pin" cx="153" cy="325" r="4" />
            <circle className="landmark-pin" cx="374" cy="306" r="4" />
          </svg>
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="city-card city-card-back">
            <span className="card-label">УЛААНБААТАР · НУУЦ ЭРЭЛ</span>
            <div className="map-lines" />
          </div>
          <div className="gift">
            <div className="gift-ribbon gift-ribbon-vertical" />
            <div className="gift-ribbon gift-ribbon-horizontal" />
            <div className="gift-bow gift-bow-left" />
            <div className="gift-bow gift-bow-right" />
          </div>
          <Link
            className="hero-gandan-pin"
            href="/hunts"
            aria-label="Гандангийн үүдний эрлийг үзэх"
          >
            <span className="hero-gandan-pin-icon" aria-hidden="true">✦</span>
            <span>ГАНДАН · ҮҮД</span>
          </Link>
          <div className="art-tag">
            <span className="tag-sparkle">✳</span>
            <span>
              <strong>Жижигхэн нууц</strong>
              <small>том инээмсэглэл</small>
            </span>
          </div>
          <span className="hero-scene-chip" aria-hidden="true">
            <i />
            <span>ДАРААГИЙН ЭРЭЛ<br /><strong>ХОТЫН ТӨВД</strong></span>
          </span>
          <span className="art-caption">ХОТООР ДҮҮРЭН БОЛОМЖ</span>
        </div>
      </section>

      <section className="city-feature" aria-labelledby="city-feature-title">
        <span
          className="mongol-knot-band city-knot-top"
          aria-hidden="true"
        />
        <span
          className="mongol-knot-band city-knot-bottom"
          aria-hidden="true"
        />
        <div className="city-feature-copy">
          <p className="city-feature-kicker">УЛААНБААТАР · ХОТЫН ЗҮРХ</p>
          <h2 id="city-feature-title">
            Танил хот.
            <br />
            <span>Шинэ нууц.</span>
          </h2>
          <p>
            Blue Sky, Shangri-La хоёрын дунд хотын дараагийн жижиг адал явдал
            нуугдаж байж мэднэ.
          </p>
          <div className="city-feature-landmarks">
            <span>
              <i className="landmark-key landmark-key-blue" />
              BLUE SKY TOWER
            </span>
            <span>
              <i className="landmark-key landmark-key-shangri" />
              SHANGRI-LA
            </span>
          </div>
        </div>
        <svg
          aria-hidden="true"
          className="city-feature-art"
          fill="none"
          preserveAspectRatio="xMidYMax meet"
          viewBox="0 0 1000 460"
        >
          <defs>
            <linearGradient id="skylineBlue" x1="322" x2="486" y1="75" y2="410">
              <stop stopColor="#2787ff" />
              <stop offset="1" stopColor="#102d79" />
            </linearGradient>
            <linearGradient id="skylineDark" x1="645" x2="805" y1="90" y2="420">
              <stop stopColor="#172849" />
              <stop offset="1" stopColor="#070d1d" />
            </linearGradient>
            <radialGradient id="skylineGlow">
              <stop stopColor="#168dff" stopOpacity=".34" />
              <stop offset="1" stopColor="#168dff" stopOpacity="0" />
            </radialGradient>
            <pattern
              height="22"
              id="towerWindows"
              patternUnits="userSpaceOnUse"
              width="22"
            >
              <path d="M4 5h10v9H4z" fill="#70ddff" fillOpacity=".62" />
            </pattern>
            <pattern
              height="24"
              id="hotelWindows"
              patternUnits="userSpaceOnUse"
              width="24"
            >
              <path d="M5 6h12v10H5z" fill="#67d5ff" fillOpacity=".5" />
            </pattern>
          </defs>
          <circle cx="605" cy="205" fill="url(#skylineGlow)" r="310" />
          <circle
            cx="830"
            cy="89"
            r="29"
            fill="#b5ecff"
            fillOpacity=".88"
          />
          <circle cx="830" cy="89" r="44" stroke="#8bdfff" strokeOpacity=".2" />
          <g className="skyline-stars" fill="#b8eaff">
            <circle cx="514" cy="91" r="2" />
            <circle cx="569" cy="147" r="1.5" />
            <circle cx="734" cy="62" r="2" />
            <circle cx="907" cy="156" r="1.5" />
            <circle cx="550" cy="220" r="1.5" />
            <path d="M928 87v12m-6-6h12M600 62v9m-4.5-4.5h9" />
          </g>
          <g className="skyline-blue">
            <path
              d="M322 418V208c0-27 17-52 43-68l87-55v333H322Z"
              fill="url(#skylineBlue)"
              stroke="#53caff"
              strokeWidth="2"
            />
            <path
              d="M322 418V208c0-27 17-52 43-68l87-55v333H322Z"
              fill="url(#towerWindows)"
              opacity=".8"
            />
            <path d="M365 140v278m43-306v306M322 213h130M322 245h130M322 277h130M322 309h130M322 341h130M322 373h130" />
            <path d="m360 146 5-6 7 1m80-53v-20m-8 20h16" />
          </g>
          <g className="skyline-hotel">
            <path
              d="M649 418V108h107v310H649Z"
              fill="url(#skylineDark)"
              stroke="#6bcbff"
              strokeWidth="2"
            />
            <path
              d="M649 418V108h107v310H649Z"
              fill="url(#hotelWindows)"
              opacity=".92"
            />
            <path
              d="M628 418V263h21v155m107-204h58v204h-58M640 108h125M628 418h196"
            />
            <path d="M674 108V88h55v20m-65 37h87m-87 30h87m-87 30h87m-87 30h87m-87 30h87m-87 30h87m-87 30h87m-87 30h87m-87 30h87" />
          </g>
          <path
            className="skyline-road"
            d="M273 418h596m-565 18h533M491 418l-25 34m174-34 25 34"
          />
          <path className="skyline-route" d="M270 361c82-38 117-6 173 1s102-14 145-40 82-6 118 3" />
          <circle className="skyline-pin" cx="588" cy="327" r="5" />
          <path d="M0 460h1000" stroke="#4289cb" strokeOpacity=".35" />
        </svg>
        <span className="city-feature-index" aria-hidden="true">
          UB · 01
        </span>
      </section>

      <div className="story-ribbon" aria-label="Хоёр долоо хоног тутам шинэ эрэл">
        <div className="story-ribbon-track" aria-hidden="true">
          <span>ХОТООР НЭГ НУУЦ</span>
          <span>✳</span>
          <span>ХОЁР ДОЛОО ХОНОГ ТУТАМ</span>
          <span>✳</span>
          <span>ШИНЭ БЭЛЭГ · ШИНЭ СЭЖҮҮР</span>
          <span>✳</span>
          <span>ХОТООР НЭГ НУУЦ</span>
          <span>✳</span>
          <span>ХОЁР ДОЛОО ХОНОГ ТУТАМ</span>
          <span>✳</span>
          <span>ШИНЭ БЭЛЭГ · ШИНЭ СЭЖҮҮР</span>
          <span>✳</span>
        </div>
      </div>

      <section className="how section-wrap landing-how" id="how-it-works">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ГУРВАН АЛХАМ</p>
            <h2>Тоглоом ийм энгийн.</h2>
          </div>
          <Link className="text-link" href="/hunts">
            Бүх сэжүүрийг үзэх →
          </Link>
        </div>
        <div className="steps">
          {steps.map((step) => (
            <article className="step" key={step.number}>
              <span className="step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="account-section section-wrap" id="account">
        <div className="account-intro">
          <p className="eyebrow">НЭГДЭЭРЭЙ</p>
          <h2>Нууц эрэлд оролцоход бэлэн үү?</h2>
          <p>
            Имэйлээр ирэх нэг удаагийн холбоосоор нэвтэрнэ. Нууц үг хэрэггүй;
            бүртгэл болон нэвтрэлт нэг дор.
          </p>
          <ul>
            <li>Бэлэг, сэжүүр нийтлэх</li>
            <li>Олсон бэлгээ тэмдэглэх</li>
            <li>Аюулгүй байдлын асуудлыг мэдээлэх</li>
          </ul>
        </div>
        <AccountAccess />
      </section>

      <section
        className="sample-hunt-section section-wrap"
        aria-labelledby="sample-hunt-title"
      >
        <div className="sample-hunt-heading">
          <div>
            <p className="eyebrow">ЖИШЭЭ ЭРЭЛ · ЗОХИОМОЛ</p>
            <h2 id="sample-hunt-title">Нууц бэлэг ингэж харагдана.</h2>
          </div>
          <p>Жижигхэн бэлэг, бодож олсон сэжүүр, хамгийн чухал нь аюулгүй байршил.</p>
        </div>

        <article className="sample-hunt-card">
          <div className="sample-map" aria-hidden="true">
            <svg fill="none" viewBox="0 0 520 360">
              <path className="sample-map-block" d="M37 45h164v95H37zM288 34h190v88H288zM44 224h139v94H44zM309 225h162v93H309z" />
              <path className="sample-map-road" d="M-5 182h535M236-12v390M14 157l190-155M289 376l232-226" />
              <path className="sample-map-route" d="M74 267c67-20 78-111 166-105s73 81 173 17" />
              <circle className="sample-map-stop" cx="74" cy="267" r="7" />
              <circle className="sample-map-stop sample-map-stop-end" cx="413" cy="179" r="8" />
              <path className="sample-map-tree" d="M126 81c-15 0-23 13-16 25-16 3-13 25 3 26h29c17-2 17-24 2-27 7-11-3-24-18-24Zm0 51v24m-11 0h22M356 264c-13 0-19 11-13 21-13 3-11 20 3 21h23c14-2 14-19 2-22 6-9-3-20-15-20Zm0 42v19m-9 0h18" />
              <path className="sample-map-pin" d="M413 157c-13 0-23 10-23 23 0 17 23 41 23 41s23-24 23-41c0-13-10-23-23-23Z" />
              <circle className="sample-map-pin-center" cx="413" cy="180" r="7" />
              <text className="sample-map-label" x="48" y="62">ХОТЫН ТӨВ</text>
              <text className="sample-map-label" x="313" y="52">ОЛОН НИЙТИЙН ОРЧИН</text>
              <text className="sample-map-note" x="50" y="205">ЯВГАН ЗАМ</text>
            </svg>
            <span className="sample-map-stamp">ЗӨВШӨӨРӨЛТЭЙ<br />НИЙТИЙН ОРЧИН</span>
          </div>

          <div className="sample-hunt-copy">
            <div className="sample-hunt-meta">
              <span className="sample-demo-badge">ЗОХИОМОЛ ЖИШЭЭ</span>
              <span className="sample-hunt-number">ЭРЭЛ № 001</span>
            </div>
            <p className="sample-hunt-label">НУУЖ БУЙ БЭЛЭГ</p>
            <h3>Жижигхэн тэмдэглэлийн дэвтэр</h3>
            <div className="sample-gift-tags">
              <span>Наалттай багц</span>
              <span>Өдрийн тэмдэглэл</span>
              <span>Жижиг сюрприз</span>
            </div>

            <div className="sample-clue">
              <p className="sample-hunt-label">СЭЖҮҮР</p>
              <blockquote>
                “Хотын төвийн нээлттэй талбайд, хөх тэнгэр өөд харсан зүгт.
                Зөвшөөрөлтэй цэгийн ойролцоо жижигхэн тэмдэг чамайг хүлээнэ.”
              </blockquote>
              <span className="sample-clue-caption">— Зохиомол жишээ, бодит байршил биш</span>
            </div>

            <div className="sample-hunt-location">
              <span aria-hidden="true">⌖</span>
              <span>
                <strong>Ерөнхий бүс</strong>
                <small>Хотын төв · нарийн хаяг, координатгүй</small>
              </span>
            </div>

            <div className="sample-safety">
              <span aria-hidden="true">✳</span>
              Бодит эрэлд зөвшөөрөлтэй, аюулгүй олон нийтийн цэг сонгож,
              бэлгээ хариуцлагатайгаар байрлуулна.
            </div>
            <Link className="sample-hunt-link" href="/hunts">
              Эрлийн самбар үзэх <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>
      </section>

      <footer className="footer">
        <Link className="brand" href="/" aria-label="Triple Trouble нүүр хуудас">
          <span className="brand-mark">T</span>
          <span>triple trouble</span>
        </Link>
        <p>Хотын өдөр тутмын амьдралд жаахан ид шид нэмье.</p>
        <span className="footer-location">УЛААНБААТАР, МОНГОЛ</span>
      </footer>
    </main>
  );
}
