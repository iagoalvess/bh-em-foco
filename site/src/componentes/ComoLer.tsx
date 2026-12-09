import type { Ref } from 'react'
import type { Dados } from '../lib/tipos.ts'

const pc = (a: number, b: number) => ((100 * a) / b).toFixed(1).replace('.', ',')

export function ComoLer({ D, ref }: { D: Dados; ref: Ref<HTMLDialogElement> }) {
  const passos = [
    <>
      <b>Escolha furtos ou roubos.</b> Furto é sem violência (celular sumiu da mesa). Roubo tem violência ou
      ameaça.
    </>,
    <>
      <b>Escolha a pergunta do mapa:</b> <b>Onde há mais</b> (na legenda, troque entre o total e o total por
      km², mais justo entre bairro grande e pequeno) ou <b>Hora do dia</b> (o período do dia com mais
      registros em cada lugar, nos últimos 12 meses).
    </>,
    <>
      <b>Clique numa regional</b> para ver os bairros, e num bairro para a ficha. Para a cidade inteira em
      bairros, use "Todos os bairros" no canto do mapa. Embaixo do mapa, troque o período.
    </>,
  ]
  return (
    <dialog ref={ref} aria-labelledby="tComoLer">
      <div className="flex items-center gap-4">
        <img
          src="/img/garca-vazio.png"
          alt="A garça da Pampulha, símbolo do BH em Foco"
          className="h-[88px] w-[132px] rounded object-cover mix-blend-multiply"
        />
        <div>
          <p className="rotulo m-0">Como ler</p>
          <h2 id="tComoLer" className="text-[28px]">
            Onde, quando e o quê.
          </h2>
        </div>
      </div>
      <ol className="my-[18px] list-none p-0">
        {passos.map((p, i) => (
          <li key={i} className="my-3 flex gap-3">
            <i className="bg-texto text-fundo grid h-[30px] w-[30px] flex-none place-items-center rounded font-extrabold not-italic">
              {i + 1}
            </i>
            <div>{p}</div>
          </li>
        ))}
      </ol>
      <p className="rotulo mt-1 mb-2">Termos que usamos</p>
      <dl className="mb-4 grid grid-cols-[150px_1fr] gap-x-3.5 gap-y-1.5 text-[13px]">
        <dt className="font-extrabold">Por km²</dt>
        <dd className="text-suave m-0">
          Registros divididos pela área. Compara bairro grande e pequeno de forma justa.
        </dd>
        <dt className="font-extrabold">Manteve</dt>
        <dd className="text-suave m-0">
          A diferença em relação ao período anterior é pequena demais para dizer que mudou.
        </dd>
        <dt className="font-extrabold">Dentro do normal</dt>
        <dd className="text-suave m-0">O mês ficou no que se esperava para a época do ano.</dd>
      </dl>
      <p className="bg-fundo m-0 rounded px-4 py-3.5">
        <b>Registro não é risco.</b> Os números são ocorrências registradas na polícia. Muito furto não é
        registrado, e registrar depende da confiança em cada lugar. O Centro tem pouca gente morando e muita
        gente passando. Ficam fora do mapa, mas contam no total: {pc(D.furto.semBairro, D.furto.total)}% dos
        furtos e {pc(D.meta.semBairro, D.meta.totalBH)}% dos roubos, que não têm bairro.
      </p>
      <form method="dialog" className="mt-[18px]">
        <button className="botao forte">Entendi</button>
      </form>
    </dialog>
  )
}
