import Link from "next/link";
import { ContactLine, DpoLine, LegalPage, Provider } from "@/components/site/legal";
import { LEGAL_VERSIONS } from "@/lib/legal";

export const metadata = { title: "Privacidade e LGPD", description: "Como o NEXORA trata dados pessoais, cookies e os direitos dos titulares (LGPD)." };

const SUBPROCESSORS = [
  ["Supabase", "Banco de dados e autenticação", "Estados Unidos"],
  ["Vercel", "Hospedagem do site e do sistema", "Estados Unidos"],
  ["Asaas", "Processamento de pagamentos (PIX, boleto, cartão)", "Brasil"],
  ["Serviço de e-mail transacional", "Envio de confirmações e avisos, quando ativado", "Estados Unidos"],
];

const COOKIES = [
  ["Sessão (sb-…)", "Mantém você conectado com segurança", "Até sair ou expirar"],
  ["nx_org", "Lembra a empresa ativa no painel", "1 ano"],
  ["nx_plan_intent / nx_buy_now", "Lembra o plano escolhido no site até o cadastro", "7 dias"],
  ["Preferências locais", "Tema claro/escuro e aviso de cookies", "No seu navegador"],
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade" updated="29 de novembro de 2026" version={LEGAL_VERSIONS.privacy}>
      <section>
        <h2>1. Quem somos e nossos papéis</h2>
        <p>Esta Política explica como <Provider /> (“NEXORA”) trata dados pessoais, conforme a Lei nº 13.709/2018 (LGPD) e o Marco Civil da Internet (Lei nº 12.965/2014).</p>
        <ul>
          <li><strong>Controlador:</strong> o NEXORA decide sobre os dados da sua conta (nome, e-mail, senha), da empresa cadastrada, da cobrança e dos registros de acesso.</li>
          <li><strong>Operador:</strong> para os dados que a sua empresa cadastra no sistema (clientes, contatos, fornecedores, colaboradores), o controlador é a sua empresa. O NEXORA apenas os trata para prestar o serviço, conforme os <Link href="/termos">Termos de uso</Link>.</li>
        </ul>
      </section>

      <section>
        <h2>2. Dados que tratamos</h2>
        <ul>
          <li><strong>Cadastro:</strong> nome, e-mail e senha (guardada apenas de forma irreversível).</li>
          <li><strong>Empresa:</strong> razão social, CPF/CNPJ, segmento, endereço e configurações.</li>
          <li><strong>Cobrança:</strong> plano, situação da assinatura, histórico de pagamentos e o CPF/CNPJ do pagador. Dados completos de cartão ficam somente com o Asaas.</li>
          <li><strong>Registros de acesso e segurança:</strong> endereço IP, data e hora de acesso e trilha de auditoria de alterações.</li>
          <li><strong>Aceites:</strong> versão dos documentos aceitos, data, hora, IP e navegador.</li>
          <li><strong>Contato:</strong> dados enviados pelo formulário do site, usados apenas para responder.</li>
        </ul>
        <p>Não vendemos dados pessoais e não usamos os dados cadastrados pela sua empresa para publicidade.</p>
      </section>

      <section>
        <h2>3. Para que usamos e com qual base legal</h2>
        <table>
          <thead><tr><th>Finalidade</th><th>Base legal (LGPD, art. 7º)</th></tr></thead>
          <tbody>
            <tr><td>Criar a conta, autenticar e prestar o serviço contratado</td><td>Execução de contrato</td></tr>
            <tr><td>Cobrar a assinatura e emitir comprovantes</td><td>Execução de contrato e obrigação legal</td></tr>
            <tr><td>Guardar registros de acesso por 6 meses</td><td>Obrigação legal (Marco Civil, art. 15)</td></tr>
            <tr><td>Segurança, prevenção a fraudes e melhoria do produto</td><td>Legítimo interesse</td></tr>
            <tr><td>Responder contatos e solicitações</td><td>Procedimentos preliminares a contrato / legítimo interesse</td></tr>
            <tr><td>Enviar novidades e ofertas</td><td>Consentimento, revogável a qualquer momento</td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>4. Com quem compartilhamos (suboperadores)</h2>
        <p>Compartilhamos dados somente com fornecedores essenciais para o funcionamento do serviço, sob contrato e com obrigações de segurança e confidencialidade:</p>
        <table>
          <thead><tr><th>Fornecedor</th><th>Para quê</th><th>Onde</th></tr></thead>
          <tbody>{SUBPROCESSORS.map(([n, f, w]) => <tr key={n}><td>{n}</td><td>{f}</td><td>{w}</td></tr>)}</tbody>
        </table>
        <p>Também podemos compartilhar dados quando exigido por lei ou por ordem de autoridade competente.</p>
      </section>

      <section>
        <h2>5. Transferência internacional</h2>
        <p>O banco de dados e a hospedagem ficam em servidores nos Estados Unidos. A transferência ocorre para executar o contrato com você e com fornecedores que adotam cláusulas contratuais e medidas de segurança compatíveis com a LGPD (art. 33).</p>
      </section>

      <section>
        <h2>6. Como protegemos os dados</h2>
        <ul>
          <li>Isolamento entre empresas aplicado no próprio banco de dados (Row Level Security), testado automaticamente.</li>
          <li>Conexões criptografadas (HTTPS/TLS) e armazenamento criptografado pelo provedor do banco.</li>
          <li>Papéis e permissões por área, limite de tentativas de login e trilha de auditoria.</li>
          <li>Em caso de incidente de segurança relevante, comunicaremos os afetados e a ANPD nos termos da lei.</li>
        </ul>
        <p>Nenhum sistema é totalmente imune a falhas; por isso recomendamos que cada empresa exporte periodicamente os seus dados.</p>
      </section>

      <section>
        <h2>7. Por quanto tempo guardamos</h2>
        <ul>
          <li><strong>Conta e dados da empresa:</strong> enquanto a conta estiver ativa e, depois do encerramento, pelo prazo de retenção configurado pela empresa (mínimo de 180 dias), para permitir a exportação. Depois, são excluídos ou anonimizados.</li>
          <li><strong>Registros de acesso:</strong> no mínimo 6 meses (Marco Civil).</li>
          <li><strong>Dados de cobrança:</strong> pelo prazo exigido pela legislação fiscal (em regra, 5 anos).</li>
          <li><strong>Aceites dos documentos:</strong> enquanto puderem ser necessários para comprovar a contratação.</li>
        </ul>
      </section>

      <section>
        <h2 id="direitos">8. Seus direitos como titular</h2>
        <p>Você pode pedir confirmação de tratamento, acesso, correção, anonimização, bloqueio ou eliminação de dados desnecessários, portabilidade, informação sobre compartilhamento e revogação do consentimento (LGPD, art. 18). Pelo próprio sistema você já pode:</p>
        <ul>
          <li>baixar uma cópia dos seus dados pessoais em <strong>Configurações › Privacidade</strong>;</li>
          <li>exportar os dados da empresa e excluir a conta ou a empresa nessa mesma tela.</li>
        </ul>
        <p>Para os demais pedidos, fale com o encarregado (item 10). Respondemos em até 15 dias. Se os seus dados foram cadastrados por uma empresa que usa o NEXORA, encaminharemos o pedido a ela, que é a controladora. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </section>

      <section>
        <h2 id="cookies">9. Cookies</h2>
        <p>Usamos <strong>apenas cookies essenciais</strong>, necessários para o site e o sistema funcionarem. Não usamos cookies de publicidade nem de rastreamento de terceiros.</p>
        <table>
          <thead><tr><th>Cookie</th><th>Para quê</th><th>Duração</th></tr></thead>
          <tbody>{COOKIES.map(([n, f, d]) => <tr key={n}><td>{n}</td><td>{f}</td><td>{d}</td></tr>)}</tbody>
        </table>
        <p>Você pode apagar os cookies no navegador; nesse caso será preciso entrar novamente.</p>
      </section>

      <section>
        <h2>10. Encarregado de dados (DPO) e contato</h2>
        <p>Encarregado pelo tratamento de dados pessoais: <DpoLine />. Outros assuntos: <ContactLine />.</p>
      </section>

      <section>
        <h2>11. Crianças e adolescentes</h2>
        <p>O NEXORA é destinado a empresas e a maiores de 18 anos. Não coletamos intencionalmente dados de menores como usuários da plataforma.</p>
      </section>

      <section>
        <h2>12. Alterações desta Política</h2>
        <p>Podemos atualizar esta Política. A versão vigente e a data ficam no topo desta página, e mudanças relevantes serão avisadas por e-mail ou no sistema.</p>
      </section>
    </LegalPage>
  );
}
