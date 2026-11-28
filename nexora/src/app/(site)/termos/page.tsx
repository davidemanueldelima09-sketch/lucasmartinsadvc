import { LegalPage } from "@/components/site/legal";

export const metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" updated="28 de novembro de 2026">
      <section>
        <h2>1. Objeto</h2>
        <p>Estes Termos regulam o uso da plataforma NEXORA, software de gestão empresarial oferecido como serviço (SaaS) mediante assinatura. Ao criar uma conta, o usuário declara ter lido e aceito estes Termos e a Política de privacidade.</p>
      </section>
      <section>
        <h2>2. Conta e organização</h2>
        <ul>
          <li>Cada conta pertence a uma pessoa física identificada; o acesso é pessoal e intransferível.</li>
          <li>Uma organização (empresa) é criada por um usuário, que se torna seu <strong>proprietário</strong> e pode convidar outros usuários com papéis e permissões.</li>
          <li>O cliente é responsável pela veracidade dos dados cadastrados e pela gestão de acessos da sua equipe.</li>
        </ul>
      </section>
      <section>
        <h2>3. Avaliação gratuita e assinatura</h2>
        <ul>
          <li>Novas organizações recebem período de avaliação conforme o plano divulgado, sem cobrança.</li>
          <li>Após a avaliação, o uso depende da contratação de um plano, com cobrança mensal ou anual antecipada.</li>
          <li>Os pagamentos são processados por instituição de pagamento parceira (Asaas). O NEXORA não armazena dados completos de cartão.</li>
          <li>Em caso de inadimplência, o acesso poderá ser limitado após aviso, mantendo-se os dados preservados pelo prazo de retenção.</li>
        </ul>
      </section>
      <section>
        <h2>4. Uso aceitável</h2>
        <p>É proibido utilizar a plataforma para fins ilícitos, tentar acessar dados de outras organizações, realizar engenharia reversa, testes de carga ou de segurança não autorizados, ou contornar limites técnicos e de plano.</p>
      </section>
      <section>
        <h2>5. NEXORA AI</h2>
        <p>O assistente de inteligência artificial gera respostas a partir dos dados da organização do usuário. As respostas têm caráter informativo e devem ser conferidas antes de decisões financeiras, fiscais ou contábeis. O uso está sujeito aos limites do plano contratado.</p>
      </section>
      <section>
        <h2>6. Disponibilidade e suporte</h2>
        <p>Empregamos esforços razoáveis para manter a plataforma disponível, com backups periódicos. Manutenções programadas serão comunicadas com antecedência sempre que possível.</p>
      </section>
      <section>
        <h2>7. Cancelamento</h2>
        <p>O cliente pode cancelar a assinatura a qualquer momento; o acesso permanece até o fim do período pago. Mediante solicitação, os dados podem ser exportados antes da exclusão definitiva, observado o prazo de retenção.</p>
      </section>
      <section>
        <h2>8. Responsabilidade</h2>
        <p>O NEXORA não se responsabiliza por decisões tomadas com base em dados inseridos incorretamente pelo cliente, nem por obrigações fiscais e legais do cliente, que permanecem de sua exclusiva responsabilidade.</p>
      </section>
      <section>
        <h2>9. Foro</h2>
        <p>Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro da comarca da sede da empresa fornecedora, salvo disposição legal em contrário aplicável ao consumidor.</p>
      </section>
    </LegalPage>
  );
}
