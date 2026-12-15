import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Carousel } from "react-bootstrap";
import { FaEdit, FaHeart, FaRegHeart, FaTrash } from "react-icons/fa";
import { BsChevronDown, BsChevronUp } from "react-icons/bs";
import IkonaKategorije from "../UI/IkonaKategorije";
import Odbrojavanje from "../Odbrojavanje";

function formatirajDatum(datumVrijednost) {
  if (!datumVrijednost) return "-";
  const datum = new Date(datumVrijednost);
  if (isNaN(datum.getTime())) return "-";

  return datum.toLocaleString("hr-HR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function srcSetSlike(slikaItem) {
  if (!slikaItem || typeof slikaItem !== 'object') return undefined;

  const dijelovi = [
    [slikaItem.urlMala, '320w'],
    [slikaItem.urlSrednja, '640w'],
    [slikaItem.urlVelika, '960w'],
  ]
    .filter(([url]) => Boolean(url))
    .map(([url, opis]) => `${url} ${opis}`);

  return dijelovi.length > 0 ? dijelovi.join(', ') : undefined;
}

export function dohvatiIzvorSlike(slikaItem) {
  if (!slikaItem) return "";
  const slika =
    typeof slikaItem === "object"
      ? slikaItem.url || slikaItem.putanja || slikaItem.slika
      : slikaItem;

  if (typeof slika !== "string") return "";
  if (slika.startsWith("data:") || slika.startsWith("http") || slika.startsWith("/")) {
    return slika;
  }

  return `data:image/jpeg;base64,${slika}`;
}

function OpisPredmeta({ tekst }) {
  const [prosireno, setProsireno] = useState(false);
  const [prelazi, setPrelazi] = useState(false);
  const tekstRef = useRef(null);
  const sadrzaj = (tekst || "").trim() || "Bez opisa.";

  useEffect(() => {
    const element = tekstRef.current;
    if (!element || prosireno) return;

    const provjeri = () => {
      setPrelazi(element.scrollHeight > element.clientHeight + 1);
    };

    provjeri();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", provjeri);
      return () => window.removeEventListener("resize", provjeri);
    }

    const observer = new ResizeObserver(provjeri);
    observer.observe(element);
    return () => observer.disconnect();
  }, [sadrzaj, prosireno]);

  const stilSkraceno = {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };

  const mozeSeSiriti = prelazi || prosireno;

  return (
    <div className="position-relative">
      <Card.Text
        className="text-secondary small mb-1"
        title={sadrzaj}
        style={{
          minHeight: "3em",
          paddingRight: mozeSeSiriti ? "1.8rem" : undefined,
        }}>
        <span
          ref={tekstRef}
          role={prelazi && !prosireno ? "button" : undefined}
          tabIndex={prelazi && !prosireno ? 0 : undefined}
          onClick={() => {
            const oznaceno = window.getSelection();
            if (oznaceno && oznaceno.toString() !== "") return;
            if (prelazi && !prosireno) setProsireno(true);
          }}
          onKeyDown={(e) => {
            if (prelazi && !prosireno && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setProsireno(true);
            }
          }}
          style={
            prosireno
              ? { cursor: "default" }
              : { ...stilSkraceno, cursor: prelazi ? "pointer" : "default" }
          }>
          {sadrzaj}
        </span>
      </Card.Text>
      {mozeSeSiriti && (
        <Button
          type="button"
          variant="light"
          size="sm"
          className="position-absolute bottom-0 end-0 border rounded-circle d-inline-flex align-items-center justify-content-center p-0"
          style={{ width: "1.5rem", height: "1.5rem" }}
          onClick={() => setProsireno((v) => !v)}
          aria-expanded={prosireno}
          title={prosireno ? "Prikaži manje" : "Prikaži cijeli opis"}
          aria-label={prosireno ? "Prikaži manje" : "Prikaži cijeli opis"}>
          {prosireno ? (
            <BsChevronUp size={13} aria-hidden="true" />
          ) : (
            <BsChevronDown size={13} aria-hidden="true" />
          )}
        </Button>
      )}
    </div>
  );
}

export default function PredmetKartica({
  predmet,
  kategorijaNaziv = "Nepoznato",
  kategorijaIkona = "",
  oznake = [],
  jeOmiljen = false,
  onToggleOmiljeni,
  jeZavrseno = false,
  onBid,
  mozeUredivati = false,
  onEdit,
  onDelete,
}) {
  if (!predmet) return null;

  const jeBlokiran = predmet.status === "BLOKIRAN";
  const jeOtkazan = predmet.status === "OTKAZAN";
  const nijeAktivan = jeZavrseno || jeBlokiran || jeOtkazan;
  const listaOznaka = Array.isArray(oznake) ? oznake : [];
  const brojVidljivihOznaka = predmet.stanje ? 2 : 3;
  const listaSlika =
    Array.isArray(predmet.slikeDetalji) && predmet.slikeDetalji.length > 0
      ? predmet.slikeDetalji
      : Array.isArray(predmet.slike)
        ? predmet.slike
        : predmet.slikaUrls
          ? Array.isArray(predmet.slikaUrls)
            ? predmet.slikaUrls
            : [predmet.slikaUrls]
          : predmet.slika
            ? [predmet.slika]
            : [];
  const velicineSlike =
    "(max-width: 575.98px) 100vw, (max-width: 991.98px) 50vw, (max-width: 1199.98px) 33vw, 25vw";

  const imaPonuda = Array.isArray(predmet.ponude) && predmet.ponude.length > 0;
  const zadnjaPonuda = imaPonuda
    ? predmet.ponude[predmet.ponude.length - 1].cijena
    : null;

  return (
    <Card className="h-100 shadow-sm border-0 overflow-hidden position-relative">
      {onToggleOmiljeni && (
        <button
          type="button"
          className="btn rounded-circle d-flex align-items-center justify-content-center p-0 shadow-sm border-0"
          style={{
            position: "absolute",
            top: ".5rem",
            right: ".5rem",
            zIndex: 10,
            width: "2.25rem",
            height: "2.25rem",
            backgroundColor: "rgba(255, 255, 255, 0.9)",
          }}
          onClick={(e) => {
            e.stopPropagation();
            onToggleOmiljeni();
          }}
          aria-pressed={jeOmiljen}
          aria-label={
            jeOmiljen
              ? `Ukloni ${predmet.naziv} iz omiljenih`
              : `Dodaj ${predmet.naziv} u omiljene`
          }
          title={jeOmiljen ? "Ukloni iz omiljenih" : "Dodaj u omiljene"}>
          {jeOmiljen ? (
            <FaHeart color="#dc3545" aria-hidden="true" />
          ) : (
            <FaRegHeart color="#6c757d" aria-hidden="true" />
          )}
        </button>
      )}

      {listaSlika.length > 1 ? (
        <Carousel
          data-bs-theme="dark"
          interval={null}
          className="bg-light"
          aria-label={`Galerija slika predmeta ${predmet.naziv}`}>
          {listaSlika.map((slikaItem, idx) => (
            <Carousel.Item key={idx}>
              <img
                className="d-block w-100 predmet-slika"
                src={dohvatiIzvorSlike(slikaItem)}
                srcSet={srcSetSlike(slikaItem)}
                sizes={velicineSlike}
                alt={`${predmet.naziv} – slika ${idx + 1}`}
                loading={idx === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            </Carousel.Item>
          ))}
        </Carousel>
      ) : listaSlika.length === 1 ? (
        <div className="predmet-slika-wrap">
          <Card.Img
            variant="top"
            className="predmet-slika"
            src={dohvatiIzvorSlike(listaSlika[0])}
            srcSet={srcSetSlike(listaSlika[0])}
            sizes={velicineSlike}
            alt={predmet.naziv}
            loading="eager"
            decoding="async"
          />
        </div>
      ) : (
        <div className="predmet-slika-wrap text-muted d-flex align-items-center justify-content-center bg-light">
          <small>Nema slike</small>
        </div>
      )}

      <Card.Body className="d-flex flex-column" style={{ padding: "0.7rem 0.8rem" }}>
        <div className="d-flex align-items-center gap-2 mb-1">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: "1.9rem",
              height: "1.9rem",
              backgroundColor: "#e7f1ff",
            }}>
            <IkonaKategorije nazivIkona={kategorijaIkona} nazivKategorije={kategorijaNaziv} />
          </div>
          <div className="flex-grow-1" style={{ minWidth: 0 }}>
            <Card.Title className="mb-0 fs-6 text-break" style={{ color: "#1a3580" }}>
              {predmet.naziv}
            </Card.Title>
            {predmet.godinaNastanka && (
              <small className="text-muted d-block text-truncate">
                Godina: {predmet.godinaNastanka}.
              </small>
            )}
          </div>
        </div>

        <OpisPredmeta tekst={predmet.opis} />

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 border-top pt-2 mb-1 small">
          <span className="text-muted">
            Početna: <strong className="text-dark">{predmet.pocetnaCijena} €</strong>
          </span>
          {imaPonuda && (
            <Badge bg="success" className="fw-normal">
              Zadnja: {zadnjaPonuda} €
            </Badge>
          )}
        </div>

        {(predmet.stanje || listaOznaka.length > 0) && (
          <div className="d-flex flex-wrap align-items-center gap-1 mb-1">
            {predmet.stanje && (
              <Badge bg="secondary" className="fw-normal">
                {predmet.stanje}
              </Badge>
            )}
            {listaOznaka.slice(0, brojVidljivihOznaka).map((oznaka, i) => (
              <Badge
                key={i}
                bg="info"
                text="dark"
                className="fw-normal text-truncate"
                style={{ maxWidth: "7rem" }}>
                {oznaka}
              </Badge>
            ))}
            {listaOznaka.length > brojVidljivihOznaka && (
              <Badge bg="light" text="dark" className="fw-normal border">
                +{listaOznaka.length - brojVidljivihOznaka}
              </Badge>
            )}
          </div>
        )}

        <div
          className="small text-muted text-truncate"
          title={kategorijaNaziv}>
          Kategorija: {kategorijaNaziv}
        </div>

        <div>
          <div className="small text-muted d-flex flex-wrap justify-content-between align-items-center gap-1">
            <span className="text-nowrap" title={formatirajDatum(predmet.zavrsava)}>
              {jeBlokiran
                ? "Blokirana"
                : jeOtkazan
                  ? "Otkazana"
                  : jeZavrseno
                    ? "Završila"
                    : "Završava"}
              : {formatirajDatum(predmet.zavrsava)}
            </span>
            {nijeAktivan ? (
              <span className="ms-auto fw-semibold text-nowrap text-danger">
                {jeBlokiran
                  ? "Aukcija je blokirana"
                  : jeOtkazan
                    ? "Aukcija je otkazana"
                    : "Aukcija je završila"}
              </span>
            ) : (
              <span className="ms-auto fw-semibold text-nowrap text-dark">
                <Odbrojavanje zavrsava={predmet.zavrsava} />
              </span>
            )}
          </div>
        </div>

        <div className="d-flex gap-2 mt-auto pt-2 border-top">
          <Button
            variant="primary"
            size="sm"
            className="flex-grow-1"
            disabled={nijeAktivan}
            onClick={onBid}>
            {jeBlokiran
              ? "Aukcija je blokirana"
              : jeOtkazan
                ? "Aukcija je otkazana"
                : jeZavrseno
                  ? "Aukcija je završila"
                  : "Tvoja ponuda"}
          </Button>
          {mozeUredivati && (
            <>
              <Button
                variant="outline-warning"
                size="sm"
                onClick={onEdit}
                title="Promjena predmeta"
                aria-label={`Promjena predmeta: ${predmet.naziv}`}>
                <FaEdit aria-hidden="true" />
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={onDelete}
                title="Brisanje predmeta"
                aria-label={`Brisanje predmeta: ${predmet.naziv}`}>
                <FaTrash aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}
