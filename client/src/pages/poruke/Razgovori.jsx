import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, ListGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import Heading from "../../components/UI/Heading";
import PorukeService from "../../services/poruke/PorukeService";
import useLoading from "../../hooks/useLoading";

function formatirajDatum(datum) {
  if (!datum) return "";
  return new Date(datum).toLocaleString("hr-HR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatirajCijenu(centi) {
  if (centi == null) return "";
  return new Intl.NumberFormat("hr-HR", {
    style: "currency",
    currency: "EUR",
  }).format(centi / 100);
}

export default function Razgovori() {
  const { showLoading, hideLoading } = useLoading();
  const [razgovori, setRazgovori] = useState([]);
  const [greska, setGreska] = useState(null);
  const [ucitavanje, setUcitavanje] = useState(true);

  useEffect(() => {
    let otkazano = false;

    async function ucitaj() {
      showLoading();
      try {
        const odgovor = await PorukeService.getRazgovore();
        if (otkazano) return;
        setRazgovori(odgovor?.data ?? []);
        setGreska(odgovor?.success === false ? odgovor.message : null);
      } catch (error) {
        console.error("Greška pri učitavanju razgovora:", error);
        if (!otkazano) setGreska("Razgovore trenutno nije moguće učitati.");
      } finally {
        hideLoading();
        if (!otkazano) setUcitavanje(false);
      }
    }

    ucitaj();
    return () => {
      otkazano = true;
    };
  }, []);

  return (
    <>
      <Heading as="h2" color="azure" className="mb-4">
        Poruke
      </Heading>

      {greska && <Alert variant="danger">{greska}</Alert>}

      {!ucitavanje && razgovori.length === 0 && !greska && (
        <Alert variant="info">
          Nemate razgovora. Razgovor se otvara nakon što aukcija završi i ako
          ste prodavač ili pobjednik.
        </Alert>
      )}

      <ListGroup>
        {razgovori.map((razgovor) => (
          <ListGroup.Item
            key={razgovor.id}
            className="bg-white border-0 mb-2 rounded shadow-sm">
            <div className="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div className="fw-semibold" style={{ color: "#1a3580" }}>
                  {razgovor.predmet?.naziv}
                </div>
                <div className="small text-muted">
                  Vi ste{" "}
                  <Badge bg={razgovor.uloga === "prodavac" ? "warning" : "info"} text="dark">
                    {razgovor.uloga === "prodavac" ? "prodavač" : "kupac"}
                  </Badge>
                  {razgovor.predmet?.trenutnaCijena != null && (
                    <> · {formatirajCijenu(razgovor.predmet.trenutnaCijena)}</>
                  )}
                </div>
                <div className="small text-muted mt-2">
                  {razgovor.zadnjaPoruka
                    ? `${razgovor.zadnjaPoruka.moja ? "Vi: " : ""}${razgovor.zadnjaPoruka.sadrzaj}`
                    : "Još nema poruka."}
                </div>
                <div className="small text-muted">
                  {formatirajDatum(razgovor.zadnjaPoruka?.createdAt ?? razgovor.createdAt)}
                </div>
              </div>
              <Button
                as={Link}
                to={`/razgovori/${razgovor.id}`}
                variant="primary"
                size="sm">
                Otvori
              </Button>
            </div>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </>
  );
}
