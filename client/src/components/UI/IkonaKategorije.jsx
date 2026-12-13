// Uvoz ikona za kategorije
import { FaComputer } from "react-icons/fa6";
import { TbCarSuv } from "react-icons/tb";
import { GiDiamondRing } from "react-icons/gi";
import { GiPostStamp } from "react-icons/gi";
import { VscTools } from "react-icons/vsc";
import { RiBookShelfLine } from "react-icons/ri";
import { PiHandCoinsBold } from "react-icons/pi";
import { MdWatch } from "react-icons/md";
import { IoImagesOutline } from "react-icons/io5";
import { LiaMotorcycleSolid } from "react-icons/lia";
import { PiVinylRecord } from "react-icons/pi";
import { VscWorkspaceUnknown } from "react-icons/vsc";
import { CiHeart } from "react-icons/ci";
import { GiMusicalNotes, GiRifle, GiViolin } from "react-icons/gi";

function normaliziraj(tekst) {
  return String(tekst ?? "")
    .trim()
    .toLowerCase()
    .replaceAll("č", "c")
    .replaceAll("ć", "c")
    .replaceAll("š", "s")
    .replaceAll("ž", "z")
    .replaceAll("đ", "d");
}

function sadrzi(tekst, ...dijelovi) {
  return dijelovi.some((dio) => tekst.includes(dio));
}

/**
 * Ikona se određuje prvo po nazivu kategorije, pa po polju `ikona`.
 * Tako i kategorija koja je obrisana i ponovno kreirana (bez `ikona`)
 * dobiva ispravnu ikonu na temelju naziva.
 */
export default function IkonaKategorije({ nazivIkona, nazivKategorije }) {
  const ikona = normaliziraj(nazivIkona);
  const naziv = normaliziraj(nazivKategorije);
  const kljuc = `${naziv} ${ikona}`.trim();

  if (sadrzi(kljuc, "glazba") || ikona === "lp") {
    return <GiMusicalNotes size={25} color="#7c3aed" />;
  }

  if (sadrzi(kljuc, "instrument")) {
    return <GiViolin size={25} color="#b45309" />;
  }

  if (sadrzi(kljuc, "oruzje", "oružje")) {
    return <GiRifle size={25} color="#b91c1c" />;
  }

  if (sadrzi(kljuc, "racunal", "računal", "elektronika")) {
    return <FaComputer size={25} color="#473625" />;
  }

  if (sadrzi(kljuc, "auti", "oldtimer")) {
    return <TbCarSuv size={25} color="#1a3580" />;
  }

  if (sadrzi(kljuc, "satov")) {
    return <MdWatch size={25} color="#1a3580" />;
  }

  if (sadrzi(kljuc, "nakit")) {
    return <GiDiamondRing size={25} color="#3a2b09" />;
  }

  if (sadrzi(kljuc, "numizmatika")) {
    return <PiHandCoinsBold size={25} color="#b2bbb2" />;
  }

  if (sadrzi(kljuc, "beletristika")) {
    return <RiBookShelfLine size={25} color="#27ec1d" />;
  }

  if (sadrzi(kljuc, "filatelija")) {
    return <GiPostStamp size={25} color="#27ec1d" />;
  }

  if (sadrzi(kljuc, "alati")) {
    return <VscTools size={25} color="#27ec1d" />;
  }

  if (sadrzi(kljuc, "umjetnine")) {
    return <IoImagesOutline size={25} color="#27ec1d" />;
  }

  if (sadrzi(kljuc, "motocikl", "motori")) {
    return <LiaMotorcycleSolid size={25} color="#27ec1d" />;
  }

  if (sadrzi(kljuc, "omiljeni")) {
    return <CiHeart size={25} color="#b70707" />;
  }

  return <VscWorkspaceUnknown size={25} color="#1a3580" />;
}
