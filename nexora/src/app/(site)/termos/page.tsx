import Link from "next/link";
import { ContactLine, LegalPage, Provider } from "@/components/site/legal";
import { LEGAL, LEGAL_VERSIONS } from "@/lib/legal";

export const metadata = { title: "Termos de uso", description: "Condições de uso e de assinatura da plataforma NEXORA." };

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" updated="29 de novembro de 2026" version={LEGAL_VERSIONS.terms}>
      <section>
        <h2>1. Quem somos e o que estes Termos regulam</h2>
        <p>A plataforma NEXORA é oferecida por <Provider /> (“NEXORA”, “nós”). Estes Termos regulam o uso do software de gestão empresarial NEXORA, oferecido como serviço pela internet (SaaS), e formam o contrato entre o NEXORA e a pessoa física ou jurídica que cria uma conta ou contrata um plano (“Cliente”).</p>
        <p>Ao criar a conta, o Cliente declara ter lido e aceito estes Termos e a <Link href="/privacidade">Política de privacidade</Link>. O aceite fica registrado com data, hora e endereço IP. Contato: <ContactLine />.</p>
      </section>

      <section>
        <h2>2. Conta, usuários e responsabilidades do Cliente</h2>
        <ul>
          <li>Para usar o NEXORA é preciso ter 18 anos ou mais e poderes para representar a empresa cadastrada.</li>
          <li>O acesso é pessoal e intransferível. O Cliente cuida do sigilo das senhas e dos acessos que concede à sua equipe, escolhendo os papéis e permissões de cada usuário.</li>
          <li>O Cliente é responsável pela veracidade dos dados que cadastra e por ter base legal (por exemplo, consentimento ou contrato) para inserir dados pessoais de seus próprios clientes, fornecedores e colaboradores.</li>
          <li>O NEXORA é uma ferramenta de apoio à gestão. Ele <strong>não substitui contador, advogado ou o cumprimento das obrigações fiscais, trabalhistas e contábeis</strong> do Cliente, nem emite documentos fiscais.</li>
        </ul>
      </section>

      <section>
        <h2>3. Avaliação gratuita</h2>
        <p>Novas empresas recebem um período de avaliação gratuita, informado na página de planos, sem cobrança e sem necessidade de cartão. Ao final, o uso continua apenas com a contratação de um plano; nada é cobrado automaticamente ao término da avaliação.</p>
        <p>Empresas criadas pelo link de indicação de um cliente ou parceiro ganham 7 dias a mais de teste grátis. Quem indicou pode receber benefícios conforme as <Link href="/parceiros#regras">regras do programa de indicação e parceiros</Link>, que fazem parte destes Termos. Benefícios obtidos com fraude, auto-indicação ou contas criadas só para isso são cancelados.</p>
      </section>

      <section>
        <h2>4. Planos, preços e pagamento</h2>
        <ul>
          <li>Preços, limites e recursos de cada plano são os informados na <Link href="/planos">página de planos</Link> e na tela de contratação no momento da compra.</li>
          <li>A cobrança é antecipada, mensal ou anual, e <strong>renova automaticamente</strong> ao fim de cada período até que o Cliente cancele.</li>
          <li>Os pagamentos (PIX, boleto ou cartão) são processados pelo Asaas, instituição de pagamento parceira. O NEXORA não armazena dados completos de cartão.</li>
          <li>Reajustes de preço serão comunicados com pelo menos 30 dias de antecedência e valem a partir da renovação seguinte. O Cliente pode cancelar antes, se não concordar.</li>
          <li>Em caso de atraso, o Cliente é avisado. Persistindo o atraso, o acesso pode ser limitado, sem perda dos dados durante o prazo de retenção.</li>
        </ul>
      </section>

      <section>
        <h2>5. Cancelamento e arrependimento</h2>
        <ul>
          <li>O Cliente pode cancelar a qualquer momento, sem multa, em <strong>Configurações › Plano e cobrança</strong>. A renovação é interrompida e o acesso segue até o fim do período já pago.</li>
          <li><strong>Direito de arrependimento:</strong> em até 7 dias da primeira contratação de um plano, o Cliente pode desistir e receber de volta o valor pago, solicitando em <ContactLine /> (art. 49 do Código de Defesa do Consumidor).</li>
          <li>Fora desse prazo, valores de períodos já iniciados não são devolvidos proporcionalmente, salvo falha do serviço atribuível ao NEXORA ou disposição legal em contrário.</li>
          <li>Após o encerramento da conta, o Cliente pode exportar seus dados durante o prazo de retenção; depois disso eles são excluídos ou anonimizados, conforme a Política de privacidade.</li>
        </ul>
      </section>

      <section>
        <h2>6. Proteção de dados (acordo de tratamento)</h2>
        <p>Em relação aos dados pessoais que o Cliente cadastra na plataforma (clientes, contatos, fornecedores, colaboradores), o <strong>Cliente é o controlador</strong> e o <strong>NEXORA é o operador</strong>, nos termos da Lei nº 13.709/2018 (LGPD). Nessa condição, o NEXORA se compromete a:</p>
        <ul>
          <li>tratar esses dados apenas para prestar o serviço e conforme as instruções do Cliente, sem usá-los para finalidade própria;</li>
          <li>manter medidas de segurança adequadas, incluindo isolamento entre empresas, controle de acesso por papéis e trilha de auditoria;</li>
          <li>usar apenas os suboperadores listados na Política de privacidade, exigindo deles proteção equivalente;</li>
          <li>comunicar o Cliente sem demora injustificada sobre incidente de segurança que possa afetar esses dados, com as informações disponíveis para que ele cumpra suas obrigações perante a ANPD e os titulares;</li>
          <li>apoiar o Cliente no atendimento aos direitos dos titulares, oferecendo exportação e exclusão de dados;</li>
          <li>excluir ou devolver os dados ao fim do contrato, ressalvada a guarda exigida por lei.</li>
        </ul>
      </section>

      <section>
        <h2>7. Uso aceitável</h2>
        <p>É proibido usar a plataforma para fins ilícitos; inserir dados obtidos sem base legal; tentar acessar dados de outras empresas; realizar engenharia reversa, testes de carga ou de segurança não autorizados; enviar código malicioso; ou contornar limites técnicos e de plano. O descumprimento pode levar à suspensão da conta, com aviso sempre que possível.</p>
      </section>

      <section>
        <h2>8. Propriedade intelectual</h2>
        <p>O software, a marca e o conteúdo do NEXORA pertencem ao NEXORA. O Cliente recebe uma licença de uso não exclusiva e intransferível enquanto o contrato estiver vigente. <strong>Os dados inseridos pelo Cliente continuam sendo do Cliente.</strong></p>
      </section>

      <section>
        <h2>9. Disponibilidade e suporte</h2>
        <p>Empregamos esforços razoáveis para manter a plataforma disponível e segura, mas não garantimos funcionamento ininterrupto ou livre de erros. Manutenções programadas serão comunicadas com antecedência sempre que possível. O suporte é prestado pelos canais informados no plano contratado.</p>
      </section>

      <section>
        <h2>10. Limitação de responsabilidade</h2>
        <p>Na máxima extensão permitida pela lei, o NEXORA não responde por lucros cessantes ou danos indiretos, nem por decisões tomadas pelo Cliente com base nas informações do sistema. A responsabilidade total do NEXORA fica limitada ao valor pago pelo Cliente nos 12 meses anteriores ao fato. Esta limitação não se aplica a casos de dolo ou culpa grave, nem afasta direitos que a lei não permita limitar.</p>
      </section>

      <section>
        <h2>11. Alterações destes Termos</h2>
        <p>Podemos atualizar estes Termos para refletir mudanças no serviço ou na lei. Alterações relevantes serão comunicadas por e-mail ou no próprio sistema com pelo menos 15 dias de antecedência. Se não concordar, o Cliente pode cancelar antes de a mudança valer.</p>
      </section>

      <section>
        <h2>12. Lei aplicável e foro</h2>
        <p>Aplica-se a lei brasileira. Fica eleito o foro {LEGAL.city ? `da comarca de ${LEGAL.city}` : "da comarca da sede do NEXORA"}, ressalvado o direito do consumidor de propor ação no foro do seu domicílio, quando aplicável o Código de Defesa do Consumidor.</p>
      </section>
    </LegalPage>
  );
}
