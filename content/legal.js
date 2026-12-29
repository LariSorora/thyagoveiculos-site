// Páginas institucionais. Textos de garantia baseados na revisão jurídica de 28/11/2026.
// Termos, privacidade e cookies: rascunho para revisão do advogado antes da publicação.
'use strict';
module.exports = ({ site, esc }) => {
  const nome = esc(site.nome);
  const ident = esc(site.identificacao) + (site.cnpj ? `, CNPJ ${esc(site.cnpj)}` : '');
  const zap = `<a href="https://wa.me/${site.whatsapp}">WhatsApp ${esc(site.whatsapp_exibicao)}</a>`;
  const sec = (titulo, ...ps) => `<h2>${titulo}</h2>${ps.map(p => p.startsWith('<') ? p : `<p>${p}</p>`).join('')}`;
  const ul = itens => `<ul>${itens.map(i => `<li>${i}</li>`).join('')}</ul>`;

  const faqGarantias = [
    ['Os veículos anunciados têm garantia?', 'Os direitos e as garantias variam conforme a natureza da venda. Na compra de lojas e vendedores profissionais, aplica-se o Código de Defesa do Consumidor. Nas vendas eventuais entre particulares, aplicam-se, em regra, as disposições do Código Civil. Eventuais garantias adicionais são informadas durante a negociação.'],
    ['Qual é a garantia de um carro comprado em uma loja parceira?', 'O Código de Defesa do Consumidor estabelece o prazo legal de 90 dias para reclamação de defeitos aparentes ou de fácil constatação, contado da entrega do veículo. Para defeitos ocultos, esse prazo começa quando o problema se torna evidente. A garantia legal não se limita ao motor e ao câmbio, observadas as condições de uso e o desgaste natural do veículo.'],
    ['Carros comprados de particulares também têm garantia?', 'A compra entre particulares segue, em regra, o Código Civil, que prevê direitos ao comprador em situações como a identificação de defeitos ocultos preexistentes à venda. Os prazos e as condições são diferentes daqueles aplicáveis às compras realizadas em lojas.'],
    ['Qual é o papel do Thyago na compra do veículo?', 'Atuo como consultor automotivo e intermediador: ajudo na busca, na seleção, na simulação de financiamento e na negociação. A compra é formalizada diretamente entre o comprador e o vendedor do veículo. Meu compromisso é um atendimento transparente, diligente e responsável durante todo o processo.'],
    ['Se eu tiver algum problema com o carro depois da compra, posso falar com o Thyago?', 'Sim. O meu atendimento não termina quando você recebe as chaves. Se surgir algum problema, eu ajudo na comunicação com o vendedor, oriento sobre os próximos passos e acompanho as tratativas. Esse suporte não substitui nem limita os direitos e as garantias previstos em lei.'],
  ];

  return [
    {
      path: '/garantias-e-intermediacao/',
      titulo: 'Garantias e intermediação',
      desc: `Como funciona a consultoria e a intermediação da ${site.nome}, e quais são os direitos do comprador na compra de loja e de particular.`,
      lead: 'Como funciona o meu trabalho de consultoria e intermediação, e quais são os seus direitos na compra de um carro de loja ou de particular.',
      faq: faqGarantias,
      html: [
        sec('Sobre a nossa atuação',
          `A ${nome} atua na prestação de serviços de consultoria e intermediação de negociações de veículos novos, seminovos e usados, aproximando compradores, lojas parceiras e proprietários particulares.`,
          'Nosso trabalho consiste em auxiliar na busca e seleção de veículos, na avaliação preliminar de condições comerciais, nas simulações de financiamento, na negociação e no acompanhamento do processo de compra e venda.',
          'A comercialização dos veículos anunciados é formalizada diretamente entre o comprador e o respectivo vendedor.'),
        sec('Remuneração dos serviços',
          'Na intermediação de compra dos veículos disponíveis em nosso catálogo, não há cobrança direta pelo serviço de consultoria ao comprador. A remuneração pelo serviço é realizada pelo vendedor.',
          `O serviço personalizado de busca de veículos (Car Hunter) custa ${esc(site.car_hunter_valor)}, cobrados somente se a compra de um veículo encontrado pelo serviço for concluída. Os critérios da busca, o prazo e as condições do atendimento são alinhados previamente.`,
          'A intermediação de venda de veículos particulares possui condições comerciais próprias, apresentadas e acertadas antes do anúncio.'),
        sec('Compra de veículos de lojas parceiras',
          'As compras realizadas junto a lojas, concessionárias e demais fornecedores profissionais estão sujeitas às disposições do Código de Defesa do Consumidor (Lei nº 8.078/1990).',
          'Para produtos duráveis, como veículos, a legislação estabelece o prazo de 90 dias para reclamação de vícios aparentes ou de fácil constatação, contado da entrega do bem. No caso de vícios ocultos, a contagem do prazo tem início quando o defeito se torna evidente.',
          'A garantia legal independe de previsão contratual. Eventuais garantias contratuais adicionais oferecidas pelo vendedor ou fabricante complementam os direitos previstos em lei.'),
        sec('Compra de veículos de particulares',
          'As negociações realizadas entre particulares que não exercem atividade comercial habitual são regidas, em regra, pelo Código Civil (Lei nº 10.406/2002).',
          'A legislação estabelece direitos relacionados a defeitos ocultos preexistentes à venda que comprometam a utilização do veículo ou reduzam seu valor, observados os requisitos e prazos legais.',
          'As condições comerciais e eventuais garantias adicionais deverão ser esclarecidas antes da formalização da compra.'),
        sec('Informações sobre os veículos e laudos cautelares',
          'Os anúncios apresentam informações obtidas junto aos vendedores e, quando aplicável, por meio de documentos, laudos e verificações realizadas durante o processo de consultoria.',
          'Os veículos que possuem laudo cautelar ou outros diferenciais documentados são identificados individualmente no catálogo.',
          'O laudo cautelar possui escopo próprio e não substitui uma avaliação mecânica completa, tampouco representa garantia de inexistência de defeitos presentes ou futuros.',
          'Recomendamos que o comprador conheça as condições do veículo, consulte a documentação disponível e, sempre que necessário, solicite uma avaliação técnica especializada antes de concluir a compra.'),
        sec('Financiamento e avaliação de veículos na troca',
          'As simulações de financiamento possuem caráter preliminar. A aprovação do crédito, as taxas de juros, os encargos e as condições definitivas dependem da análise e dos critérios da instituição financeira responsável.',
          'As avaliações preliminares de veículos oferecidos na troca estão sujeitas à avaliação presencial e à confirmação das condições comerciais.'),
        sec('Suporte no pós-venda',
          `A ${nome} oferece suporte após a conclusão da compra, auxiliando na comunicação entre as partes e no encaminhamento de eventuais demandas relacionadas à negociação.`,
          'A consultoria responde pelos serviços que presta, nos termos da legislação aplicável.',
          'O suporte no pós-venda não constitui garantia contratual própria sobre o veículo e não exclui, restringe ou substitui os direitos do comprador, nem as responsabilidades legalmente atribuídas às partes envolvidas na negociação.'),
        sec('Transparência e direitos do consumidor',
          'Nosso compromisso é conduzir as negociações com transparência, boa-fé, diligência e respeito aos direitos das partes envolvidas.',
          'Nenhuma das informações apresentadas nesta página implica renúncia ou limitação de direitos assegurados pela legislação brasileira.',
          `Em caso de dúvidas sobre nossos serviços, sobre um veículo anunciado ou sobre uma negociação realizada, fale conosco pelo ${zap}.`),
        `<h2>Perguntas frequentes</h2><div class="faq">${faqGarantias.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`,
      ].join(''),
    },
    {
      path: '/termos-de-uso/',
      titulo: 'Termos de uso',
      desc: `Condições de uso do site e do catálogo da ${site.nome}.`,
      lead: 'Condições para usar este site e o catálogo de veículos.',
      html: [
        sec('1. Sobre o site', `Este site é mantido por ${ident} e apresenta o serviço de consultoria e intermediação automotiva e um catálogo de veículos de lojas parceiras e de proprietários particulares. Ao usar o site, você concorda com estes termos.`),
        sec('2. Natureza do catálogo', 'Os veículos anunciados não pertencem à consultoria. Preços, características, fotos e disponibilidade são informados pelos vendedores e podem mudar sem aviso. Confirme as informações antes de concluir qualquer negociação.', 'A publicação de um anúncio não constitui reserva do veículo. Simulações de financiamento e avaliações de troca são estimativas.'),
        sec('3. Contato e atendimento', 'O atendimento é feito pelo WhatsApp. As mensagens iniciadas pelos botões do site trazem um texto sugerido, que você pode editar antes de enviar.'),
        sec('4. Propriedade intelectual', `Os textos, fotos, marca, logotipo, layout e demais conteúdos deste site pertencem à ${nome} ou são usados com autorização, e são protegidos pela Lei nº 9.610/1998 (direitos autorais) e pela Lei nº 9.279/1996 (propriedade industrial).`, 'É proibido copiar, reproduzir, distribuir ou adaptar o conteúdo do site, total ou parcialmente, inclusive fotos de veículos, sem autorização prévia e por escrito.'),
        sec('5. Links externos', 'O site contém links para serviços de terceiros, como WhatsApp, Instagram, Facebook Marketplace e Google. O uso desses serviços segue as regras de cada plataforma.'),
        sec('6. Privacidade', 'O tratamento de dados pessoais segue a nossa <a href="/privacidade/">Política de privacidade</a>.'),
        sec('7. Alterações', 'Estes termos podem ser atualizados a qualquer momento. A data da última atualização aparece no topo da página.'),
        sec('8. Contato', `Dúvidas sobre estes termos: ${zap}.`),
      ].join(''),
    },
    {
      path: '/privacidade/',
      titulo: 'Política de privacidade',
      desc: `Como a ${site.nome} trata dados pessoais, conforme a Lei Geral de Proteção de Dados (LGPD).`,
      lead: 'Como tratamos os seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).',
      html: [
        sec('1. Quem é o controlador', `O controlador dos dados é ${ident}. Contato para assuntos de privacidade: ${zap}.`),
        sec('2. Quais dados tratamos',
          '<b>Dados que você nos envia</b>, normalmente pelo WhatsApp: nome, telefone, cidade, veículo de interesse, veículo para troca e informações para simulação de financiamento, como CPF, data de nascimento, renda e valor de entrada.',
          '<b>Dados de navegação</b>, coletados automaticamente quando ferramentas de análise estão ativas: páginas visitadas, cliques nos botões de contato, tipo de dispositivo, cidade aproximada e origem da visita. Veja a <a href="/cookies/">Política de cookies</a>.',
          'O site não tem formulários nem cadastro de usuários. Nenhum dado é coletado sem que você inicie o contato.'),
        sec('3. Para que usamos', ul([
          'Atender a sua solicitação e apresentar veículos compatíveis com o seu perfil.',
          'Fazer simulações de financiamento e prévias de avaliação de troca.',
          'Intermediar a negociação com a loja parceira ou o proprietário do veículo.',
          'Dar suporte no pós-venda.',
          'Entrar em contato sobre veículos do seu interesse, quando você autorizar.',
          'Entender o uso do site e melhorar o atendimento.',
        ])),
        sec('4. Bases legais', 'Tratamos dados com base em procedimentos preliminares e na execução de contrato a pedido do titular, no legítimo interesse (atendimento e melhoria do site) e no consentimento, quando necessário, como para contatos futuros e cookies de publicidade.'),
        sec('5. Com quem compartilhamos', ul([
          '<b>Lojas parceiras e proprietários particulares</b> envolvidos na negociação do veículo, na medida necessária para o atendimento.',
          '<b>Instituições financeiras</b>, para simulação e análise de crédito.',
          '<b>Prestadores de serviço</b> de tecnologia, como hospedagem do site, mensagens e ferramentas de análise.',
          '<b>Autoridades</b>, quando houver obrigação legal.',
        ]), 'Não vendemos dados pessoais.'),
        sec('6. Por quanto tempo guardamos', 'Os dados são mantidos pelo tempo necessário ao atendimento e à negociação, ao suporte no pós-venda e ao cumprimento de obrigações legais. Depois disso, são excluídos ou anonimizados.'),
        sec('7. Seus direitos', 'Você pode solicitar, a qualquer momento: confirmação e acesso aos dados, correção, anonimização, bloqueio ou eliminação, portabilidade, informação sobre compartilhamentos e revogação do consentimento. Basta pedir pelo nosso WhatsApp.'),
        sec('8. Segurança', 'Adotamos medidas razoáveis para proteger os dados contra acesso não autorizado. Recomendamos enviar documentos e dados financeiros apenas pelos canais oficiais.'),
        sec('9. Alterações', 'Esta política pode ser atualizada. A data da última atualização aparece no topo da página.'),
      ].join(''),
    },
    {
      path: '/cookies/',
      titulo: 'Política de cookies',
      desc: `Como o site da ${site.nome} usa cookies e ferramentas de análise.`,
      lead: 'Como o site usa cookies e ferramentas de medição.',
      html: [
        sec('O que são cookies', 'Cookies são pequenos arquivos salvos no seu navegador que permitem reconhecer visitas e medir o uso do site.'),
        sec('Quais usamos', ul([
          '<b>Essenciais:</b> necessários para o site funcionar. Não identificam você.',
          '<b>Origem da visita:</b> guarda no seu navegador, por até 30 dias, o canal pelo qual você chegou ao site (por exemplo, Google ou Instagram). Uma sigla com essa origem aparece na mensagem do WhatsApp, e você pode apagá-la antes de enviar.',
          '<b>Análise</b> (Google Analytics, quando ativo): medem visitas, páginas vistas e cliques nos botões de contato, de forma agregada.',
          '<b>Publicidade</b> (Pixel da Meta, quando ativo): permitem mostrar anúncios no Instagram e no Facebook para quem visitou o site.',
        ])),
        sec('Como controlar', 'Você pode bloquear ou apagar cookies nas configurações do seu navegador. O site continua funcionando sem os cookies de análise e publicidade.'),
        sec('Mais informações', 'Veja também a <a href="/privacidade/">Política de privacidade</a>.'),
      ].join(''),
    },
  ];
};
