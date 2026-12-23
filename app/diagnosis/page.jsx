import SymptomChecker from '@/components/SymptomChecker';

export const metadata = {
  title: 'Controllo sintomi: quanto è urgente e a chi rivolgersi | WikiFarma',
  description: 'Descrivi i sintomi e ricevi un orientamento gratuito: urgenza, cosa puoi fare e quando andare dal medico. Non è una diagnosi.',
  alternates: { canonical: '/diagnosis' },
};

export default function DiagnosisPage() {
  return (
    <div className="diagnosis-container">
      <header className="page-head">
        <h1>Controllo sintomi</h1>
        <p>Descrivi cosa senti: ti aiutiamo a capire quanto è urgente e a chi rivolgerti.</p>
      </header>
      <SymptomChecker />
    </div>
  );
}
