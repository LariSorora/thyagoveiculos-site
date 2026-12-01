# Instruções para cadastrar carros neste repositório

Este arquivo é para o assistente de IA (ChatGPT ou outro) que cadastra carros no site da **Thyago Veículos RP** (thyagoveiculos.com.br). Leia tudo antes de criar ou alterar um carro.

Thyago é consultor automotivo e car hunter em São José do Rio Preto. Ele não é loja: os carros são de lojas parceiras ou de particulares.

## Onde ficam os arquivos

| O quê | Onde |
| --- | --- |
| Dados de cada carro | `content/carros/<REF>.json` (ex.: `content/carros/0107.json`) |
| Fotos de cada carro | `static/assets/carros/<REF>/` (ex.: `static/assets/carros/0107/`) |

**Você só cria ou altera arquivos dentro de `content/carros/`.** A única exceção: ao cadastrar um carro novo, crie também o arquivo vazio `static/assets/carros/<REF>/.gitkeep`. Ele cria a pasta onde o Thyago vai subir as fotos. Nunca mexa em nenhum outro arquivo ou pasta do repositório.

As fotos são enviadas pelo Thyago, separadamente. Um carro sem fotos não aparece no site, então você pode cadastrar os dados antes. Ele entra no ar sozinho quando as fotos chegarem.

## Como escolher o código REF

1. Liste os arquivos de `content/carros/`.
2. Pegue o maior número existente e some 1. Use 4 dígitos (ex.: depois de `0106.json` vem `0107`).
3. O nome do arquivo é o REF: `0107.json`, e o campo `ref` dentro dele também é `"0107"`.

Nunca reutilize um REF, mesmo de carro vendido ou excluído.

## Formato do arquivo

JSON válido, em UTF-8, com acentos normais. Números sem aspas, sem ponto e sem vírgula.

```json
{
  "status": "disponivel",
  "ref": "0107",
  "marca": "Chevrolet",
  "modelo": "Onix",
  "versao": "LT 1.0 Turbo",
  "ano_fabricacao": 2020,
  "ano_modelo": 2021,
  "km": 48000,
  "preco": 79900,
  "cambio": "Automático",
  "combustivel": "Flex",
  "categoria": "Hatch",
  "cor": "Prata",
  "origem": "Loja parceira",
  "fipe": 82400,
  "data_entrada": "2026-12-01",
  "etiquetas": ["Laudo cautelar 100%", "Único dono"],
  "curadoria": ["Documentação conferida", "Revisões em concessionária", "Manual e chave reserva"],
  "parecer": "Boa escolha para quem quer automático econômico para o dia a dia. Este Onix é de único dono, tem todas as revisões na concessionária e laudo cautelar sem apontamentos.",
  "itens": ["Central multimídia com Android Auto", "Câmera de ré", "6 airbags", "Ar-condicionado digital"],
  "descricao": "Acompanha manual e chave reserva. Aceita seu carro na troca e pode ser financiado.",
  "destaque": false
}
```

### Campos obrigatórios

| Campo | Tipo | Valores aceitos |
| --- | --- | --- |
| `status` | texto | `disponivel`, `reservado` ou `vendido` (sem acento) |
| `ref` | texto | 4 dígitos, igual ao nome do arquivo |
| `marca` | texto | Nome oficial: Chevrolet, Volkswagen, Fiat, Toyota... |
| `modelo` | texto | Só o modelo: Onix, Corolla, Compass |
| `versao` | texto | Como na tabela FIPE: LT 1.0 Turbo |
| `ano_fabricacao` | número | 2020 |
| `ano_modelo` | número | 2021 |
| `km` | número | 48000 |
| `preco` | número | 79900 |
| `cambio` | texto | `Manual`, `Automático`, `CVT` ou `Automatizado` |
| `combustivel` | texto | `Flex`, `Gasolina`, `Etanol`, `Diesel`, `Híbrido` ou `Elétrico` |
| `categoria` | texto | `Hatch`, `Sedã`, `SUV`, `Picape`, `Minivan` ou `Utilitário` |
| `cor` | texto | Prata, Branco, Preto, Cinza, Vermelho... |
| `origem` | texto | `Loja parceira` ou `Particular` |
| `data_entrada` | texto | Data de hoje no formato `AAAA-MM-DD` |

### Campos opcionais

| Campo | Tipo | Regra |
| --- | --- | --- |
| `fipe` | número | Valor FIPE do mês. Se for maior que o preço, o site mostra "Abaixo da FIPE" sozinho |
| `preco_anterior` | número | Só quando o preço baixar: coloque aqui o preço antigo |
| `etiquetas` | lista | Só estes valores: `Laudo cautelar 100%`, `Laudo cautelar aprovado`, `Baixa quilometragem`, `Único dono`. Não use "Abaixo da FIPE" (é automático) |
| `curadoria` | lista | Só estes valores: `Laudo cautelar aprovado`, `Documentação conferida`, `Revisões em concessionária`, `Revisões em dia`, `Único dono`, `Manual e chave reserva`, `Pneus novos`, `Sem detalhes de funilaria`, `Garantia de fábrica` |
| `parecer` | texto | "Por que eu indico este carro". Veja as regras abaixo |
| `itens` | lista | De 4 a 8 itens de série ou opcionais |
| `descricao` | texto | De 2 a 4 frases práticas |
| `video` | texto | Link do YouTube ou do Instagram |
| `destaque` | verdadeiro/falso | `true` mostra o carro na página inicial |

Não preencha o campo `fotos`: as fotos ficam na pasta do carro.

## Critério das etiquetas

Só use uma etiqueta se o Thyago informar ou se os dados comprovarem.

- **Laudo cautelar 100%:** laudo aprovado sem nenhum apontamento.
- **Laudo cautelar aprovado:** laudo aprovado com alguma observação, como retoque de pintura.
- **Baixa quilometragem:** até 18.000 km por ano de uso. Faça a conta: anos de uso × 18.000. Mostre a conta para o Thyago conferir.
- **Único dono:** só se o Thyago disser.

## Regras dos textos

O anúncio vale como oferta ao cliente e é lido pelo Google e por IAs. Use só informações que o Thyago passou. **Nunca invente** item, revisão, laudo, consumo, garantia ou histórico. Se faltar algo obrigatório, pergunte antes de criar o arquivo.

**`parecer` (Por que eu indico este carro):** 2 ou 3 frases, de 200 a 350 caracteres, em primeira pessoa. Diga para quem o carro serve, cite um fato concreto daquele carro e termine com o benefício prático.

**`itens`:** nomes específicos, como "Central multimídia com Android Auto" e não "Completo".

**`descricao`:** conservação, manutenção recente, chave reserva, troca e financiamento, só se informados.

**Nunca use:** "nunca bateu", "zero defeito", "sem nenhum problema", "garantia" (a não ser "garantia da loja conforme contrato", se o Thyago disser que existe), "aprovação garantida", "melhor preço", "imperdível", telefone, links, emojis ou CAPS LOCK.

## Alterações do dia a dia

| Situação | O que fazer |
| --- | --- |
| Vendeu | Mude `status` para `vendido`. Não apague o arquivo |
| Reservado | Mude `status` para `reservado` |
| Baixou o preço | Copie o preço atual para `preco_anterior` e coloque o novo em `preco` |
| FIPE mudou | Atualize `fipe` |

## Antes de salvar

1. Confira se o JSON é válido (aspas duplas, vírgulas entre os campos, nenhuma vírgula depois do último).
2. Confira números sem aspas e sem ponto.
3. Mostre o arquivo completo ao Thyago e peça confirmação.
4. Salve com a mensagem de commit `Cadastra 0107 Chevrolet Onix 2021` (ou `Atualiza 0107: vendido`).
5. Crie o arquivo vazio `static/assets/carros/0107/.gitkeep` e lembre o Thyago de subir as fotos nessa pasta.

Se um arquivo tiver erro, o site ignora só aquele carro e continua funcionando. Mesmo assim, confira tudo antes de salvar.
