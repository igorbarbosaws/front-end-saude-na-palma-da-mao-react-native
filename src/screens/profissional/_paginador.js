// Paginador de dias úteis do profissional: "‹ Anteriores | 08/12 a 12/12 | Próximos ›".
// Cada página mostra 5 dias úteis; dá para avançar até PAGINAS_MAX páginas (cerca de 12 semanas).
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { dataCurta } from "../../core/datetime.js";
import { isoLocal } from "./_formatos.js";
import { ALVO_MINIMO, fonte, useEscala, useTema } from "../../theme.js";

export const DIAS_POR_PAGINA = 5;
export const PAGINAS_MAX = 12;

// Dias úteis (segunda a sexta) da página `pagina` (0 = a partir de hoje), `qtd` por página.
export function diasUteisDaPagina(pagina = 0, qtd = DIAS_POR_PAGINA) {
  const inicio = pagina * qtd;
  const lista = [];
  const d = new Date();
  let contados = 0;
  while (lista.length < qtd) {
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      if (contados >= inicio) lista.push(new Date(d));
      contados += 1;
    }
    d.setDate(d.getDate() + 1);
  }
  return lista;
}

export default function Paginador({ pagina, aoMudar }) {
  const c = useTema();
  const e = useEscala();
  const dias = diasUteisDaPagina(pagina);
  const rotulo = `${dataCurta(isoLocal(dias[0])).slice(0, 5)} a ${dataCurta(isoLocal(dias[dias.length - 1])).slice(0, 5)}`;
  const botao = (nome, texto, desabilitado, destino) => (
    <Pressable accessibilityRole="button" accessibilityLabel={texto} accessibilityState={{ disabled: desabilitado }} disabled={desabilitado} onPress={() => aoMudar(destino)}
      style={{ minHeight: ALVO_MINIMO, minWidth: ALVO_MINIMO, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", justifyContent: "center", opacity: desabilitado ? 0.35 : 1 }}>
      {nome === "chevron-back" && <Ionicons name={nome} size={22} color={c.primariaEscura} />}
      <Text style={{ color: c.primariaEscura, fontSize: fonte.pequena * e + 1, fontWeight: "700" }}>{texto}</Text>
      {nome === "chevron-forward" && <Ionicons name={nome} size={22} color={c.primariaEscura} />}
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      {botao("chevron-back", "Anteriores", pagina <= 0, pagina - 1)}
      <Text accessibilityLiveRegion="polite" style={{ color: c.texto, fontSize: fonte.corpo * e, fontWeight: "700" }}>{rotulo}</Text>
      {botao("chevron-forward", "Próximos", pagina >= PAGINAS_MAX - 1, pagina + 1)}
    </View>
  );
}
