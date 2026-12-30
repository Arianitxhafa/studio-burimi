import { useTranslation } from "react-i18next";
import { useDergoRezervimetNePritje } from "../api/rezervimetNePritje";
import { useAuth } from "../context/AuthContext";
import { formatoDatenNeFjali } from "../lib/datat";
import { njoftoMenjehere } from "../lib/kujtesat";

// Rezervimet e bëra pa internet dërgohen vetë nga çdo ekran; klienti njoftohet si përfunduan.
export default function DerguesiIRezervimeve() {
  const { t } = useTranslation();
  const { sesioni } = useAuth();
  useDergoRezervimetNePritje(sesioni?.user.id, (r, refuzimi) => {
    void njoftoMenjehere(
      t(refuzimi ? "radha.nukUDerguaTitulli" : "radha.uDerguaTitulli"),
      t(refuzimi ? "radha.nukUDerguaTeksti" : "radha.uDerguaTeksti", {
        data: formatoDatenNeFjali(r.data, t),
        ora: r.ora,
      }),
      "/terminet-e-mia",
    );
  });
  return null;
}
