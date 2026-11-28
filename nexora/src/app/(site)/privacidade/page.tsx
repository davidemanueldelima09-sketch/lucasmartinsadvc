import { LegalPage } from "@/components/site/legal";

export const metadata = { title: "Privacidade e LGPD" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade" updated="28 de novembro de 2026">
      <section>
        <h2>1. Quem somos e papéis no tratamento</h2>
        <p>Em relação aos dados da conta (nome, e-mail, dados de cobrança), o NEXORA atua como <strong>controlador</strong>. Em relação aos dados que as empresas clientes cadastram na plataforma (clientes, fornecedores, colaboradores), o NEXORA atua como <strong>operador</strong>, tratando-os conforme as instruções do cliente, que é o controlador, nos termos da Lei nº 13.709/2018 (LGPD).</p>
      </section>
      <section>
        <h2>2. Dados tratados</h2>
        <ul>
          <li>Cadastro: nome, e-mail, telefone e senha (armazenada apenas em formato irreversível).</li>
          <li>Organização: razão social, CNPJ/CPF, segmento e configurações.</li>
          <li>Cobrança: identificadores de cliente e assinatura no gateway de pagamento, status e histórico de pagamentos. Dados completos de cartão não são armazenados.</li>
          <li>Uso e segurança: registros de acesso, endereço IP, trilha de auditoria de alterações.</li>
          <li>Contato: dados enviados pelo formulário do site, usados apenas para retorno.</li>
        </ul>
      </section>
      <section>
        <h2>3. Finalidades e bases legais</h2>
        <ul>
          <li>Execução do contrato: prestar o serviço, autenticar usuários e processar assinaturas.</li>
          <li>Cumprimento de obrigação legal: guarda de registros e documentos fiscais.</li>
          <li>Legítimo interesse: segurança, prevenção a fraudes e melhoria do produto, sempre com avaliação de impacto.</li>
          <li>Consentimento: comunicações de marketing, revogável a qualquer momento.</li>
        </ul>
      </section>
      <section>
        <h2>4. Compartilhamento</h2>
        <p>Compartilhamos dados apenas com fornecedores essenciais à operação — hospedagem e banco de dados, processamento de pagamentos, envio de e-mails, monitoramento de erros e o provedor do modelo de IA quando o assistente é utilizado — sob contrato e com as salvaguardas exigidas pela LGPD, inclusive para transferências internacionais.</p>
      </section>
      <section>
        <h2>5. Segurança</h2>
        <ul>
          <li>Isolamento lógico entre organizações aplicado no banco de dados (Row Level Security).</li>
          <li>Criptografia em trânsito (TLS) e em repouso.</li>
          <li>Controle de acesso por papéis, trilha de auditoria e limitação de tentativas de acesso.</li>
          <li>Backups periódicos e restauração testada.</li>
        </ul>
      </section>
      <section>
        <h2>6. Retenção</h2>
        <p>Os dados são mantidos enquanto a conta estiver ativa e, após o encerramento, pelo prazo configurado pela organização ou exigido por lei. Depois disso, são eliminados ou anonimizados.</p>
      </section>
      <section>
        <h2>7. Direitos do titular</h2>
        <p>O titular pode solicitar confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação e informações sobre compartilhamento. Pedidos relativos a dados cadastrados por uma empresa cliente serão encaminhados a ela, como controladora.</p>
      </section>
      <section>
        <h2>8. Encarregado (DPO)</h2>
        <p>Solicitações relacionadas a dados pessoais podem ser feitas pela página de contato, indicando “Privacidade” no assunto. O canal oficial do encarregado será publicado nesta seção.</p>
      </section>
    </LegalPage>
  );
}
