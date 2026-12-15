import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, ButtonGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import Heading from "../../components/UI/Heading";
import PredmetiServices from "../../services/predmeti/PredmetiServices";
import { RouteNames } from "../../constants";
import useLoading from "../../hooks/useLoading";

const STATUSI = {
  AKTIVAN: { naziv: "Aktivna", boja: "success" },
  ZAVRSEN: { naziv: "Završena", boja: "secondary" },
  OTKAZAN: { naziv: "Otkazana", boja: "warning" },
  BLOKIRAN: { naziv: "Blokirana", boja: "danger" },
};

function formatirajDatum(datum) {
  if (!datum) return "-";
  return new Date(datum).toLocaleString("hr-HR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatirajCijenu(centi) {
  if (centi == null) return "-";
  return new Intl.NumberFormat("hr-HR", {
    style: "currency",
    currency: "EUR",
  }).format(centi / 100);
}

export default function MojeAukcije() {
  const { showLoading, hideLoading, postaviNaslov } = useLoading();
  const [aukcije, setAukcije] = useState([]);
  const [filter, setFilter] = useState("SVE");
  const [greska, setGreska] = useState(null);
  const [ucitavanje, setUcitavanje] = useState(true);

  useEffect(() => {
    postaviNaslov("Moje aukcije");
    let otkazano = false;

    async function ucitaj() {
      showLoading();
      try {
        const odgovor = await PredmetiServices.getMojeAukcije();
        if (otkazano) return;
        setAukcije(odgovor?.data ?? []);
        setGreska(odgovor?.success === false ? odgovor.message : null);
      } catch (error) {
        console.error("Greška pri učitavanju vlastitih aukcija:", error);
        if (!otkazano) setGreska("Vaše aukcije trenutno nije moguće učitati.");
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

  const prikazane = useMemo(() => {
    if (filter === "AKTIVNE") {
      return aukcije.filter((a) => a.status === "AKTIVAN");
    }
    if (filter === "ZAVRSENE") {
      return aukcije.filter((a) => a.status === "ZAVRSEN");
    }
    if (filter === "BLOKIRANE") {
      return aukcije.filter(
        (a) => a.status === "BLOKIRAN" || a.status === "OTKAZAN",
      );
    }
    return aukcije;
  }, [aukcije, filter]);

  return (
    <>
      <Heading as="h2" color="azure" className="mb-3">
        Moje aukcije
      </Heading>

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <ButtonGroup size="sm">
          {[
            ["SVE", "Sve"],
            ["AKTIVNE", "Aktivne"],
            ["ZAVRSENE", "Završene"],
            ["BLOKIRANE", "Blokirane / otkazane"],
          ].map(([vrijednost, naziv]) => (
            <Button
              key={vrijednost}
              variant={filter === vrijednost ? "primary" : "outline-primary"}
              onClick={() => setFilter(vrijednost)}>
              {naziv}
            </Button>
          ))}
        </ButtonGroup>
        <Link to={RouteNames.PREDMETI}>
          <Button variant="secondary" size="sm">
            Svi predmeti
          </Button>
        </Link>
      </div>

      {greska && <Alert variant="danger">{greska}</Alert>}

      {!ucitavanje && prikazane.length === 0 && !greska && (
        <Alert variant="info">Nemate aukcija u ovoj kategoriji.</Alert>
      )}

      {prikazane.length > 0 && (
        <div className="bg-white rounded-3 shadow-sm p-2 p-md-3 mb-4">
          <div className="table-responsive">
            <table className="table table-striped table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Naziv</th>
                  <th scope="col">Datum objave</th>
                  <th scope="col">Istek</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">
                    Cijena
                  </th>
                  <th scope="col" className="text-center">
                    Ponude
                  </th>
                </tr>
              </thead>
              <tbody>
                {prikazane.map((aukcija) => {
                  const status = STATUSI[aukcija.status] ?? {
                    naziv: aukcija.status,
                    boja: "secondary",
                  };
                  return (
                    <tr key={aukcija.id}>
                      <td className="fw-semibold" style={{ color: "#1a3580" }}>
                        {aukcija.naziv}
                      </td>
                      <td>{formatirajDatum(aukcija.dodano)}</td>
                      <td>{formatirajDatum(aukcija.zavrsava)}</td>
                      <td>
                        <Badge bg={status.boja}>{status.naziv}</Badge>
                      </td>
                      <td className="text-end">
                        {formatirajCijenu(
                          aukcija.trenutnaCijena ?? aukcija.pocetnaCijena,
                        )}
                      </td>
                      <td className="text-center">
                        {aukcija._count?.ponude ?? 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
