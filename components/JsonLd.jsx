// Dati strutturati nell'HTML del server: i crawler li leggono subito. '<' e'
// escapato, cosi' il JSON non puo' chiudere il tag <script> in anticipo.
export default function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
