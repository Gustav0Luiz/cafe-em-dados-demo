/* ============================================================
   Café em Dados
   Dashboard de demonstração
   JavaScript puro
   ============================================================ */


/* ============================================================
   Configuração
   ============================================================ */

const DATA_PATH =
    "./data";


const PROJECT_REPOSITORY =
    "https://github.com/Gustav0Luiz/Cafe-em-Dados";


const DATASETS = {

    // HOME / QUALIDADE

    homeKpis:
        "home_kpis.json",

    ranking:
        "abic_company_ranking.json",

    catalog:
        "abic_product_catalog.json",

    stateOverview:
        "coffee_state_overview.json",


    // PRODUÇÃO

    productionState:
        "production_state_year.json",

    productionMunicipality:
        "production_municipality_year.json",


    // EXPORTAÇÃO

    exportKpis:
        "export_kpis.json",

    exportCountry:
        "export_country_month.json",

    exportState:
        "export_state_month.json",

    exportProduct:
        "export_product_month.json",

    exportMunicipality:
        "export_municipality_month.json",


    // INDÚSTRIA

    industryKpis:
        "industry_kpis.json",

    industryState:
        "industry_state.json",

    industryCnae:
        "industry_cnae.json",

    industryCompany:
        "industry_company.json",

    industryStatus:
        "industry_status_summary.json",

};


const cache =
    new Map();


const app =
    document.getElementById(
        "app"
    );


/* ============================================================
   Carregamento
   ============================================================ */

async function loadDataset(
    key
) {

    if (
        cache.has(
            key
        )
    ) {

        return cache.get(
            key
        );

    }


    const filename =
        DATASETS[
            key
        ];


    if (
        !filename
    ) {

        throw new Error(
            `Dataset desconhecido: ${key}`
        );

    }


    const response =
        await fetch(
            `${DATA_PATH}/${filename}`
        );


    if (
        !response.ok
    ) {

        throw new Error(
            `Não foi possível carregar ${filename}.`
        );

    }


    const data =
        await response.json();


    if (
        !Array.isArray(
            data
        )
    ) {

        throw new Error(
            `${filename} não possui o formato esperado.`
        );

    }


    cache.set(
        key,
        data
    );


    return data;

}


async function loadMany(
    keys
) {

    const values =
        await Promise.all(
            keys.map(
                key =>
                    loadDataset(
                        key
                    )
            )
        );


    return Object.fromEntries(
        keys.map(
            (
                key,
                index
            ) => [
                key,
                values[
                    index
                ],
            ]
        )
    );

}


/* ============================================================
   Helpers
   ============================================================ */

function pick(
    row,
    candidates,
    fallback = null
) {

    for (
        const candidate
        of candidates
    ) {

        if (
            Object.prototype
                .hasOwnProperty
                .call(
                    row,
                    candidate
                )
            &&
            row[
                candidate
            ] !== null
            &&
            row[
                candidate
            ] !== undefined
        ) {

            return row[
                candidate
            ];

        }

    }


    return fallback;

}


function number(
    value
) {

    const parsed =
        Number(
            value
        );


    return Number.isFinite(
        parsed
    )
        ? parsed
        : 0;

}


function escapeHtml(
    value
) {

    return String(
        value ?? ""
    )
        .replaceAll(
            "&",
            "&amp;"
        )
        .replaceAll(
            "<",
            "&lt;"
        )
        .replaceAll(
            ">",
            "&gt;"
        )
        .replaceAll(
            '"',
            "&quot;"
        )
        .replaceAll(
            "'",
            "&#039;"
        );

}


function normalize(
    value
) {

    return String(
        value ?? ""
    )
        .normalize(
            "NFD"
        )
        .replace(
            /[\u0300-\u036f]/g,
            ""
        )
        .toUpperCase()
        .trim();

}


function formatInteger(
    value
) {

    return new Intl.NumberFormat(
        "pt-BR",
        {
            maximumFractionDigits:
                0,
        }
    ).format(
        number(
            value
        )
    );

}


function formatDecimal(
    value,
    digits = 2
) {

    return new Intl.NumberFormat(
        "pt-BR",
        {
            minimumFractionDigits:
                digits,

            maximumFractionDigits:
                digits,
        }
    ).format(
        number(
            value
        )
    );

}


function compact(
    value
) {

    return new Intl.NumberFormat(
        "pt-BR",
        {
            notation:
                "compact",

            maximumFractionDigits:
                2,
        }
    ).format(
        number(
            value
        )
    );

}


function usdCompact(
    value
) {

    return (
        `US$ ${compact(value)}`
    );

}


function brlCompact(
    value
) {

    return (
        `R$ ${compact(value)}`
    );

}


function uniqueValues(
    rows,
    field
) {

    return [
        ...new Set(
            rows
                .map(
                    row =>
                        row[
                            field
                        ]
                )
                .filter(
                    value =>
                        value !== null
                        &&
                        value !== undefined
                        &&
                        value !== ""
                )
        ),
    ];

}


function groupSum(
    rows,
    groupField,
    valueFields
) {

    const groups =
        new Map();


    rows.forEach(
        row => {

            const key =
                row[
                    groupField
                ];


            if (
                !groups.has(
                    key
                )
            ) {

                const initial = {
                    [
                        groupField
                    ]:
                        key,
                };


                valueFields.forEach(
                    field => {

                        initial[
                            field
                        ] = 0;

                    }
                );


                groups.set(
                    key,
                    initial
                );

            }


            const target =
                groups.get(
                    key
                );


            valueFields.forEach(
                field => {

                    target[
                        field
                    ] += number(
                        row[
                            field
                        ]
                    );

                }
            );

        }
    );


    return [
        ...groups.values(),
    ];

}


/* ============================================================
   Componentes
   ============================================================ */

function sectionHeader(
    kicker,
    title,
    description = ""
) {

    return `

        <div class="section-header">

            <div class="section-kicker">
                ${escapeHtml(kicker)}
            </div>


            <h2 class="section-title">
                ${escapeHtml(title)}
            </h2>


            ${
                description

                    ? `
                        <div class="section-description">
                            ${escapeHtml(description)}
                        </div>
                    `

                    : ""
            }

        </div>

    `;

}


function pageHeader(
    eyebrow,
    title,
    description
) {

    return `

        <header class="page-header">

            <div class="page-eyebrow">
                ${escapeHtml(eyebrow)}
            </div>


            <h1 class="page-title">
                ${escapeHtml(title)}
            </h1>


            <div class="page-description">
                ${escapeHtml(description)}
            </div>

        </header>

    `;

}


function metricCard(
    label,
    value,
    reference
) {

    return `

        <article class="metric-card">

            <div class="metric-label">
                ${escapeHtml(label)}
            </div>


            <div class="metric-value">
                ${escapeHtml(value)}
            </div>


            <div class="metric-reference">
                ${escapeHtml(reference)}
            </div>

        </article>

    `;

}


/* ============================================================
   Tabelas
   ============================================================ */

function renderTable(
    rows,
    columns
) {

    return `

        <div class="table-wrap">

            <table>

                <thead>

                    <tr>

                        ${
                            columns.map(
                                column => `

                                    <th>
                                        ${escapeHtml(
                                            column.label
                                        )}
                                    </th>

                                `
                            ).join("")
                        }

                    </tr>

                </thead>


                <tbody>

                    ${
                        rows.map(
                            row => `

                                <tr>

                                    ${
                                        columns.map(
                                            column => {

                                                const raw =
                                                    typeof column.value ===
                                                    "function"

                                                        ? column.value(
                                                            row
                                                        )

                                                        : row[
                                                            column.value
                                                        ];


                                                const formatted =
                                                    column.format

                                                        ? column.format(
                                                            raw,
                                                            row
                                                        )

                                                        : raw ?? "-";


                                                return `

                                                    <td>
                                                        ${
                                                            escapeHtml(
                                                                formatted
                                                            )
                                                        }
                                                    </td>

                                                `;

                                            }
                                        ).join("")
                                    }

                                </tr>

                            `
                        ).join("")
                    }

                </tbody>

            </table>

        </div>

    `;

}


/* ============================================================
   Barras
   ============================================================ */

function renderBarChart(
    rows,
    {
        label,
        value,
        format = formatInteger,
        limit = 15,
    }
) {

    const sorted =
        [
            ...rows,
        ]
            .sort(
                (
                    a,
                    b
                ) =>
                    number(
                        b[
                            value
                        ]
                    )
                    -
                    number(
                        a[
                            value
                        ]
                    )
            )
            .slice(
                0,
                limit
            );


    if (
        !sorted.length
    ) {

        return `

            <div class="notice">
                Não há dados disponíveis.
            </div>

        `;

    }


    const maxValue =
        Math.max(
            ...sorted.map(
                row =>
                    number(
                        row[
                            value
                        ]
                    )
            ),
            1
        );


    return `

        <div class="chart bar-chart">

            ${
                sorted.map(
                    row => {

                        const percentage =
                            number(
                                row[
                                    value
                                ]
                            )
                            /
                            maxValue
                            *
                            100;


                        return `

                            <div class="bar-row">

                                <div
                                    class="bar-label"
                                    title="${escapeHtml(row[label])}"
                                >
                                    ${escapeHtml(row[label])}
                                </div>


                                <div class="bar-track">

                                    <div
                                        class="bar-fill"
                                        style="
                                            width:
                                                ${percentage}%;
                                        "
                                    ></div>

                                </div>


                                <div class="bar-value">

                                    ${
                                        escapeHtml(
                                            format(
                                                row[
                                                    value
                                                ]
                                            )
                                        )
                                    }

                                </div>

                            </div>

                        `;

                    }
                ).join("")
            }

        </div>

    `;

}


/* ============================================================
   Linha
   ============================================================ */

function renderLineChart(
    rows,
    {
        x,
        y,
        height = 370,
    }
) {

    const data =
        [
            ...rows,
        ]
            .sort(
                (
                    a,
                    b
                ) =>
                    number(
                        a[
                            x
                        ]
                    )
                    -
                    number(
                        b[
                            x
                        ]
                    )
            );


    if (
        !data.length
    ) {

        return `

            <div class="notice">
                Não há dados disponíveis.
            </div>

        `;

    }


    const width =
        1000;

    const left =
        75;

    const right =
        25;

    const top =
        25;

    const bottom =
        55;


    const values =
        data.map(
            row =>
                number(
                    row[
                        y
                    ]
                )
        );


    const minY =
        Math.min(
            ...values
        );


    const maxY =
        Math.max(
            ...values
        );


    const rangeY =
        (
            maxY - minY
        )
        ||
        1;


    const xPosition =
        index =>
            left
            +
            index
            *
            (
                width
                -
                left
                -
                right
            )
            /
            Math.max(
                data.length - 1,
                1
            );


    const yPosition =
        value =>
            top
            +
            (
                maxY - value
            )
            *
            (
                height
                -
                top
                -
                bottom
            )
            /
            rangeY;


    const points =
        data
            .map(
                (
                    row,
                    index
                ) =>
                    `${
                        xPosition(
                            index
                        )
                    },${
                        yPosition(
                            number(
                                row[
                                    y
                                ]
                            )
                        )
                    }`
            )
            .join(
                " "
            );


    return `

        <svg
            class="svg-chart"
            viewBox="0 0 ${width} ${height}"
        >

            ${
                [
                    0,
                    0.25,
                    0.5,
                    0.75,
                    1,
                ].map(
                    factor => {

                        const yy =
                            top
                            +
                            factor
                            *
                            (
                                height
                                -
                                top
                                -
                                bottom
                            );


                        const value =
                            maxY
                            -
                            factor
                            *
                            rangeY;


                        return `

                            <line
                                class="chart-grid"
                                x1="${left}"
                                x2="${width - right}"
                                y1="${yy}"
                                y2="${yy}"
                            ></line>


                            <text
                                class="chart-label"
                                x="${left - 10}"
                                y="${yy + 4}"
                                text-anchor="end"
                            >
                                ${escapeHtml(compact(value))}
                            </text>

                        `;

                    }
                ).join("")
            }


            <polyline
                class="chart-line"
                points="${points}"
            ></polyline>


            ${
                data.map(
                    (
                        row,
                        index
                    ) => {

                        const cx =
                            xPosition(
                                index
                            );


                        const cy =
                            yPosition(
                                number(
                                    row[
                                        y
                                    ]
                                )
                            );


                        return `

                            <circle
                                class="chart-point"
                                cx="${cx}"
                                cy="${cy}"
                                r="5"
                            ></circle>


                            <text
                                class="chart-label"
                                x="${cx}"
                                y="${height - 20}"
                                text-anchor="middle"
                            >
                                ${
                                    escapeHtml(
                                        row[
                                            x
                                        ]
                                    )
                                }
                            </text>

                        `;

                    }
                ).join("")
            }

        </svg>

    `;

}


/* ============================================================
   Donut
   ============================================================ */

function renderDonut(
    rows,
    {
        label,
        value,
    }
) {

    const palette =
        [
            "#65432e",
            "#b8895a",
            "#caa276",
            "#d9bb96",
            "#e8dccb",
            "#94877e",
        ];


    const total =
        rows.reduce(
            (
                sum,
                row
            ) =>
                sum
                +
                number(
                    row[
                        value
                    ]
                ),
            0
        )
        ||
        1;


    let cursor =
        0;


    const stops =
        rows.map(
            (
                row,
                index
            ) => {

                const start =
                    cursor;


                cursor +=
                    number(
                        row[
                            value
                        ]
                    )
                    /
                    total
                    *
                    100;


                return (
                    `${
                        palette[
                            index
                            %
                            palette.length
                        ]
                    } ${start}% ${cursor}%`
                );

            }
        );


    return `

        <div class="donut-layout">

            <div
                class="donut"
                style="
                    background:
                        conic-gradient(
                            ${stops.join(",")}
                        );
                "
            ></div>


            <div class="legend">

                ${
                    rows.map(
                        (
                            row,
                            index
                        ) => `

                            <div class="legend-item">

                                <span class="legend-label">

                                    <span
                                        class="legend-dot"
                                        style="
                                            background:
                                                ${
                                                    palette[
                                                        index
                                                        %
                                                        palette.length
                                                    ]
                                                };
                                        "
                                    ></span>

                                    ${
                                        escapeHtml(
                                            row[
                                                label
                                            ]
                                        )
                                    }

                                </span>


                                <strong>
                                    ${
                                        formatInteger(
                                            row[
                                                value
                                            ]
                                        )
                                    }
                                </strong>

                            </div>

                        `
                    ).join("")
                }

            </div>

        </div>

    `;

}


/* ============================================================
   ABIC
   ============================================================ */

function normalizeProductType(
    value
) {

    const normalized =
        normalize(
            value
        );


    if (
        normalized === "CAP"
        ||
        normalized.includes(
            "CAPSULA"
        )
    ) {

        return "Cápsulas";

    }


    if (
        normalized === "GR"
        ||
        normalized.includes(
            "GRAO"
        )
    ) {

        return "Em grão";

    }


    if (
        normalized === "TM"
        ||
        normalized.includes(
            "TORRADO"
        )
        ||
        normalized.includes(
            "MOIDO"
        )
    ) {

        return "Torrado e moído";

    }


    return (
        value
        ||
        "Não informado"
    );

}


/* ============================================================
   HOME
   ============================================================ */

async function renderHome() {

    const {
        homeKpis,
        ranking,
        catalog,
        stateOverview,
    } =
        await loadMany(
            [
                "homeKpis",
                "ranking",
                "catalog",
                "stateOverview",
            ]
        );


    const kpis =
        homeKpis[
            0
        ]
        ||
        {};


    app.innerHTML = `

        <section class="hero">

            <div class="hero-content">

                <div class="hero-eyebrow">
                    INTELIGÊNCIA SOBRE A CADEIA DO CAFÉ BRASILEIRO
                </div>


                <h1>
                    Café em Dados
                </h1>


                <div class="hero-description">

                    Uma visão integrada da cadeia do café
                    brasileiro, reunindo produção agrícola,
                    exportações, indústria e certificações.

                </div>


                <div class="tags">

                    <span class="tag">
                        Qualidade
                    </span>

                    <span class="tag">
                        Produção
                    </span>

                    <span class="tag">
                        Exportação
                    </span>

                    <span class="tag">
                        Indústria
                    </span>

                </div>

            </div>

        </section>


        <div class="demo-notice">

            <div class="demo-notice-content">

                <strong>
                    Dashboard de demonstração.
                </strong>

                Esta versão utiliza uma cópia estática
                dos dados.

                Para conhecer a arquitetura completa,
                pipeline de Engenharia de Dados e outras
                informações do projeto, acesse o
                repositório principal.

            </div>


            <a
                class="demo-notice-link"
                href="${PROJECT_REPOSITORY}"
                target="_blank"
                rel="noopener noreferrer"
            >
                Ver projeto completo
            </a>

        </div>


        <section class="section">

            ${
                sectionHeader(
                    "Visão geral",
                    "O café brasileiro em números",
                    "Indicadores centrais reunidos a partir das quatro fontes de dados do projeto."
                )
            }


            <div class="metric-grid">

                ${
                    metricCard(
                        "Produtos certificados",
                        formatInteger(
                            pick(
                                kpis,
                                [
                                    "certified_products",
                                ]
                            )
                        ),
                        `${
                            formatInteger(
                                pick(
                                    kpis,
                                    [
                                        "certified_companies",
                                    ]
                                )
                            )
                        } empresas`
                    )
                }


                ${
                    metricCard(
                        "Produção nacional",
                        `${
                            compact(
                                pick(
                                    kpis,
                                    [
                                        "coffee_production_t",
                                    ]
                                )
                            )
                        } t`,
                        `Referência: ${
                            pick(
                                kpis,
                                [
                                    "production_reference_year",
                                ],
                                "-"
                            )
                        }`
                    )
                }


                ${
                    metricCard(
                        "Valor exportado",
                        usdCompact(
                            pick(
                                kpis,
                                [
                                    "export_value_fob_usd",
                                ]
                            )
                        ),
                        `${
                            formatInteger(
                                pick(
                                    kpis,
                                    [
                                        "destination_countries",
                                    ]
                                )
                            )
                        } destinos`
                    )
                }


                ${
                    metricCard(
                        "Empresas da indústria",
                        formatInteger(
                            pick(
                                kpis,
                                [
                                    "industry_companies",
                                ]
                            )
                        ),
                        `${
                            formatInteger(
                                pick(
                                    kpis,
                                    [
                                        "industry_establishments",
                                    ]
                                )
                            )
                        } estabelecimentos`
                    )
                }

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Empresas em destaque",
                    "Índice Café em Dados",
                    "Uma visão comparativa das empresas presentes no catálogo de produtos certificados pela ABIC."
                )
            }


            <div class="ranking-explanation">

                <p>

                    O <strong>Índice Café em Dados</strong>
                    é uma métrica criada especificamente
                    para este projeto.

                    O ranking combina quatro dimensões:
                    <strong>qualidade e presença de produtos premium</strong>,
                    <strong>sustentabilidade</strong>,
                    <strong>tamanho do portfólio</strong>
                    e <strong>diversidade de categorias</strong>.

                    Participam apenas empresas com
                    pelo menos <strong>10 produtos certificados</strong>.

                    O índice não representa uma avaliação
                    oficial da ABIC nem pretende determinar
                    quais empresas são objetivamente melhores.

                </p>

            </div>


            <div id="home-ranking"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Catálogo",
                    "Produtos certificados pela ABIC",
                    "Pesquise produtos e empresas e filtre o catálogo por categoria ou estado."
                )
            }


            <div class="filters">

                <div class="field">

                    <label>
                        Buscar
                    </label>

                    <input
                        id="catalog-search"
                        type="search"
                        placeholder="Produto ou empresa..."
                    >

                </div>


                <div class="field">

                    <label>
                        Categoria
                    </label>

                    <select
                        id="catalog-category"
                    ></select>

                </div>


                <div class="field">

                    <label>
                        UF
                    </label>

                    <select
                        id="catalog-uf"
                    ></select>

                </div>

            </div>


            <div id="catalog-result"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Panorama territorial",
                    "O café pelo Brasil",
                    "Compare indicadores de produção, exportação, indústria e certificação entre os estados."
                )
            }


            <div
                class="field"
                style="
                    max-width:
                        340px;
                "
            >

                <label>
                    Indicador
                </label>


                <select id="state-metric">

                    <option value="production_t">
                        Produção
                    </option>

                    <option value="export_value_fob_usd">
                        Exportação
                    </option>

                    <option value="industry_establishments">
                        Indústria
                    </option>

                    <option value="certified_products">
                        Produtos certificados
                    </option>

                </select>

            </div>


            <div id="state-overview-chart"></div>

        </section>

    `;


    renderRanking(
        ranking
    );


    setupCatalog(
        catalog
    );


    setupStateOverview(
        stateOverview
    );

}


/* ============================================================
   Ranking
   ============================================================ */

function renderRanking(
    ranking
) {

    const rows =
        [
            ...ranking,
        ]
            .sort(
                (
                    a,
                    b
                ) =>
                    number(
                        a.ranking_position
                    )
                    -
                    number(
                        b.ranking_position
                    )
            )
            .slice(
                0,
                15
            );


    document.getElementById(
        "home-ranking"
    ).innerHTML =
        renderTable(
            rows,
            [
                {
                    label:
                        "Posição",

                    value:
                        row =>
                            `${row.ranking_position}º`,
                },

                {
                    label:
                        "Empresa",

                    value:
                        "empresa",
                },

                {
                    label:
                        "Índice",

                    value:
                        "ranking_score",

                    format:
                        value =>
                            formatDecimal(
                                value,
                                1
                            ),
                },

                {
                    label:
                        "Produtos",

                    value:
                        "total_products",

                    format:
                        formatInteger,
                },

                {
                    label:
                        "Premium",

                    value:
                        "premium_products",

                    format:
                        formatInteger,
                },

                {
                    label:
                        "Sustentáveis",

                    value:
                        "sustainable_products",

                    format:
                        formatInteger,
                },

                {
                    label:
                        "Categorias",

                    value:
                        "categories_count",

                    format:
                        formatInteger,
                },
            ]
        );

}


/* ============================================================
   Catálogo
   ============================================================ */

function setupCatalog(
    catalog
) {

    const rows =
        catalog.map(
            row => ({

                ...row,

                _type:
                    normalizeProductType(
                        row.tipo_produto
                    ),

            })
        );


    const categorySelect =
        document.getElementById(
            "catalog-category"
        );


    const ufSelect =
        document.getElementById(
            "catalog-uf"
        );


    categorySelect.innerHTML =
        [
            "Todas",
            ...uniqueValues(
                rows,
                "categoria"
            ).sort(),
        ]
            .map(
                value => `

                    <option>
                        ${escapeHtml(value)}
                    </option>

                `
            )
            .join("");


    ufSelect.innerHTML =
        [
            "Todas",
            ...uniqueValues(
                rows,
                "uf"
            ).sort(),
        ]
            .map(
                value => `

                    <option>
                        ${escapeHtml(value)}
                    </option>

                `
            )
            .join("");


    function update() {

        const search =
            normalize(
                document.getElementById(
                    "catalog-search"
                ).value
            );


        const category =
            categorySelect.value;


        const uf =
            ufSelect.value;


        const filtered =
            rows.filter(
                row => {

                    const searchText =
                        normalize(
                            `${
                                row.produto
                                ??
                                ""
                            } ${
                                row.empresa
                                ??
                                ""
                            }`
                        );


                    return (

                        (
                            !search
                            ||
                            searchText.includes(
                                search
                            )
                        )

                        &&

                        (
                            category ===
                            "Todas"
                            ||
                            row.categoria ===
                            category
                        )

                        &&

                        (
                            uf ===
                            "Todas"
                            ||
                            row.uf ===
                            uf
                        )

                    );

                }
            );


        document.getElementById(
            "catalog-result"
        ).innerHTML = `

            <div class="notice">

                <strong>
                    ${formatInteger(filtered.length)}
                </strong>

                produtos encontrados.

            </div>


            ${
                renderTable(
                    filtered,
                    [
                        {
                            label:
                                "Produto",

                            value:
                                "produto",
                        },

                        {
                            label:
                                "Empresa",

                            value:
                                "empresa",
                        },

                        {
                            label:
                                "UF",

                            value:
                                "uf",
                        },

                        {
                            label:
                                "Tipo",

                            value:
                                "_type",
                        },

                        {
                            label:
                                "Categoria",

                            value:
                                "categoria",
                        },

                        {
                            label:
                                "Intensidade",

                            value:
                                "intensidade",
                        },
                    ]
                )
            }

        `;

    }


    document.getElementById(
        "catalog-search"
    ).addEventListener(
        "input",
        update
    );


    categorySelect.addEventListener(
        "change",
        update
    );


    ufSelect.addEventListener(
        "change",
        update
    );


    update();

}


/* ============================================================
   Panorama
   ============================================================ */

function setupStateOverview(
    rows
) {

    const select =
        document.getElementById(
            "state-metric"
        );


    const config = {

        production_t: {

            label:
                "uf",

            value:
                "production_t",

            format:
                value =>
                    `${compact(value)} t`,

        },


        export_value_fob_usd: {

            label:
                "uf",

            value:
                "export_value_fob_usd",

            format:
                usdCompact,

        },


        industry_establishments: {

            label:
                "uf",

            value:
                "industry_establishments",

            format:
                formatInteger,

        },


        certified_products: {

            label:
                "uf",

            value:
                "certified_products",

            format:
                formatInteger,

        },

    };


    function update() {

        document.getElementById(
            "state-overview-chart"
        ).innerHTML =
            renderBarChart(
                rows,
                {
                    ...config[
                        select.value
                    ],

                    limit:
                        15,
                }
            );

    }


    select.addEventListener(
        "change",
        update
    );


    update();

}


/* ============================================================
   QUALIDADE
   ============================================================ */

async function renderQuality() {

    const {
        catalog,
        ranking,
    } =
        await loadMany(
            [
                "catalog",
                "ranking",
            ]
        );


    const rows =
        catalog.map(
            row => ({

                ...row,

                _type:
                    normalizeProductType(
                        row.tipo_produto
                    ),

            })
        );


    const totalProducts =
        rows.length;


    const totalCompanies =
        new Set(
            rows.map(
                row =>
                    row.empresa
            )
        ).size;


    const totalStates =
        new Set(
            rows.map(
                row =>
                    row.uf
            )
        ).size;


    const sustainable =
        rows.filter(
            row => {

                const value =
                    row.cert_sustentabilidade;


                return (
                    value === true
                    ||
                    value === 1
                    ||
                    normalize(
                        value
                    ) === "SIM"
                    ||
                    normalize(
                        value
                    ) === "TRUE"
                );

            }
        );


    const capsules =
        rows.filter(
            row =>
                row._type ===
                "Cápsulas"
        );


    app.innerHTML = `

        ${
            pageHeader(
                "QUALIDADE E CERTIFICAÇÃO",
                "O café certificado pela ABIC",
                "Explore os produtos certificados, suas categorias, formatos, intensidades, empresas e distribuição pelo Brasil."
            )
        }


        <section class="section">

            ${
                sectionHeader(
                    "Contexto",
                    "O que é a ABIC?"
                )
            }


            <div class="panel">

                <h3>
                    Associação Brasileira da Indústria de Café
                </h3>


                <p class="section-description">

                    Os dados públicos disponibilizados
                    pela ABIC permitem explorar o universo
                    dos produtos certificados e suas
                    principais características.

                </p>

            </div>


            <div class="info-grid">

                <article class="info-card">

                    <div class="info-number">
                        01
                    </div>

                    <div class="info-title">
                        Pureza
                    </div>

                    <div class="info-text">
                        Indicadores relacionados à
                        conformidade dos cafés certificados.
                    </div>

                </article>


                <article class="info-card">

                    <div class="info-number">
                        02
                    </div>

                    <div class="info-title">
                        Qualidade
                    </div>

                    <div class="info-text">
                        Categorias e características
                        presentes no catálogo.
                    </div>

                </article>


                <article class="info-card">

                    <div class="info-number">
                        03
                    </div>

                    <div class="info-title">
                        Sustentabilidade
                    </div>

                    <div class="info-text">
                        Produtos que apresentam indicação
                        de sustentabilidade.
                    </div>

                </article>

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Visão geral",
                    "A certificação em números"
                )
            }


            <div class="metric-grid">

                ${
                    metricCard(
                        "Produtos certificados",
                        formatInteger(
                            totalProducts
                        ),
                        "Catálogo analisado"
                    )
                }


                ${
                    metricCard(
                        "Empresas",
                        formatInteger(
                            totalCompanies
                        ),
                        "Empresas certificadas"
                    )
                }


                ${
                    metricCard(
                        "Estados",
                        formatInteger(
                            totalStates
                        ),
                        "UFs presentes"
                    )
                }


                ${
                    metricCard(
                        "Sustentabilidade",
                        formatInteger(
                            sustainable.length
                        ),
                        `${
                            formatDecimal(
                                sustainable.length
                                /
                                Math.max(
                                    totalProducts,
                                    1
                                )
                                *
                                100,
                                1
                            )
                        }% dos produtos`
                    )
                }

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Perfil do catálogo",
                    "Categorias dos cafés"
                )
            }


            <div id="quality-category-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Formato",
                    "Como o café chega ao consumidor"
                )
            }


            <div id="quality-type-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Cápsulas",
                    "Intensidade dos cafés em cápsula"
                )
            }


            <div id="capsule-intensity-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Explorador",
                    "Busque um café"
                )
            }


            <div class="filters">

                <div class="field">

                    <label>
                        Buscar
                    </label>

                    <input
                        id="quality-search"
                        type="search"
                        placeholder="Produto ou empresa..."
                    >

                </div>


                <div class="field">

                    <label>
                        Tipo
                    </label>

                    <select id="quality-type">

                        <option>
                            Todos
                        </option>

                        <option>
                            Torrado e moído
                        </option>

                        <option>
                            Em grão
                        </option>

                        <option>
                            Cápsulas
                        </option>

                    </select>

                </div>

            </div>


            <div id="quality-search-result"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Índice Café em Dados",
                    "Empresas em destaque"
                )
            }


            <div id="quality-ranking"></div>

        </section>

    `;


    const categories =
        groupSum(
            rows.map(
                row => ({

                    categoria:
                        row.categoria
                        ||
                        "Não informado",

                    count:
                        1,

                })
            ),
            "categoria",
            [
                "count",
            ]
        );


    document.getElementById(
        "quality-category-chart"
    ).innerHTML =
        renderBarChart(
            categories,
            {
                label:
                    "categoria",

                value:
                    "count",
            }
        );


    const types =
        groupSum(
            rows.map(
                row => ({

                    tipo:
                        row._type,

                    count:
                        1,

                })
            ),
            "tipo",
            [
                "count",
            ]
        );


    document.getElementById(
        "quality-type-chart"
    ).innerHTML =
        renderBarChart(
            types,
            {
                label:
                    "tipo",

                value:
                    "count",
            }
        );


    const intensities =
        groupSum(
            capsules
                .filter(
                    row =>
                        Number.isFinite(
                            Number(
                                row.intensidade
                            )
                        )
                )
                .map(
                    row => ({

                        intensidade:
                            String(
                                row.intensidade
                            ),

                        count:
                            1,

                    })
                ),
            "intensidade",
            [
                "count",
            ]
        )
            .sort(
                (
                    a,
                    b
                ) =>
                    number(
                        a.intensidade
                    )
                    -
                    number(
                        b.intensidade
                    )
            );


    document.getElementById(
        "capsule-intensity-chart"
    ).innerHTML =
        renderBarChart(
            intensities,
            {
                label:
                    "intensidade",

                value:
                    "count",

                limit:
                    20,
            }
        );


    document.getElementById(
        "quality-ranking"
    ).innerHTML =
        renderTable(
            [
                ...ranking,
            ]
                .sort(
                    (
                        a,
                        b
                    ) =>
                        number(
                            a.ranking_position
                        )
                        -
                        number(
                            b.ranking_position
                        )
                )
                .slice(
                    0,
                    15
                ),
            [
                {
                    label:
                        "Posição",

                    value:
                        row =>
                            `${row.ranking_position}º`,
                },

                {
                    label:
                        "Empresa",

                    value:
                        "empresa",
                },

                {
                    label:
                        "Índice",

                    value:
                        "ranking_score",

                    format:
                        value =>
                            formatDecimal(
                                value,
                                1
                            ),
                },

                {
                    label:
                        "Produtos",

                    value:
                        "total_products",

                    format:
                        formatInteger,
                },
            ]
        );


    function updateQualitySearch() {

        const search =
            normalize(
                document.getElementById(
                    "quality-search"
                ).value
            );


        const type =
            document.getElementById(
                "quality-type"
            ).value;


        const filtered =
            rows.filter(
                row => {

                    const text =
                        normalize(
                            `${
                                row.produto
                                ??
                                ""
                            } ${
                                row.empresa
                                ??
                                ""
                            }`
                        );


                    return (

                        (
                            !search
                            ||
                            text.includes(
                                search
                            )
                        )

                        &&

                        (
                            type ===
                            "Todos"
                            ||
                            row._type ===
                            type
                        )

                    );

                }
            );


        document.getElementById(
            "quality-search-result"
        ).innerHTML = `

            <div class="notice">

                <strong>
                    ${formatInteger(filtered.length)}
                </strong>

                produtos encontrados.

            </div>


            ${
                renderTable(
                    filtered,
                    [
                        {
                            label:
                                "Produto",

                            value:
                                "produto",
                        },

                        {
                            label:
                                "Empresa",

                            value:
                                "empresa",
                        },

                        {
                            label:
                                "UF",

                            value:
                                "uf",
                        },

                        {
                            label:
                                "Tipo",

                            value:
                                "_type",
                        },

                        {
                            label:
                                "Categoria",

                            value:
                                "categoria",
                        },

                        {
                            label:
                                "Intensidade",

                            value:
                                "intensidade",
                        },
                    ]
                )
            }

        `;

    }


    document.getElementById(
        "quality-search"
    ).addEventListener(
        "input",
        updateQualitySearch
    );


    document.getElementById(
        "quality-type"
    ).addEventListener(
        "change",
        updateQualitySearch
    );


    updateQualitySearch();

}


/* ============================================================
   PRODUÇÃO
   ============================================================ */

function productionType(
    row
) {

    return pick(
        row,
        [
            "tipo_cafe",
            "produto",
        ],
        "Café total"
    );

}


async function renderProduction() {

    const {
        productionState,
        productionMunicipality,
    } =
        await loadMany(
            [
                "productionState",
                "productionMunicipality",
            ]
        );


    const state =
        productionState.map(
            row => ({

                ...row,

                _year:
                    number(
                        row.ano
                    ),

                _uf:
                    row.uf
                    ??
                    "-",

                _type:
                    productionType(
                        row
                    ),

                _production:
                    number(
                        pick(
                            row,
                            [
                                "production_t",
                                "producao_t",
                            ]
                        )
                    ),

                _planted:
                    number(
                        pick(
                            row,
                            [
                                "planted_area_ha",
                                "area_plantada_ha",
                            ]
                        )
                    ),

                _harvested:
                    number(
                        pick(
                            row,
                            [
                                "harvested_area_ha",
                                "area_colhida_ha",
                            ]
                        )
                    ),

                _value:
                    number(
                        pick(
                            row,
                            [
                                "production_value_thousand_brl",
                                "valor_mil_reais",
                            ]
                        )
                    ),

            })
        );


    const years =
        uniqueValues(
            state,
            "_year"
        )
            .sort(
                (
                    a,
                    b
                ) =>
                    a - b
            );


    const latestYear =
        Math.max(
            ...years
        );


    const totalRows =
        state.filter(
            row =>
                row._year ===
                latestYear
                &&
                normalize(
                    row._type
                ).includes(
                    "TOTAL"
                )
        );


    const production =
        totalRows.reduce(
            (
                total,
                row
            ) =>
                total
                +
                row._production,
            0
        );


    const planted =
        totalRows.reduce(
            (
                total,
                row
            ) =>
                total
                +
                row._planted,
            0
        );


    const harvested =
        totalRows.reduce(
            (
                total,
                row
            ) =>
                total
                +
                row._harvested,
            0
        );


    const value =
        totalRows.reduce(
            (
                total,
                row
            ) =>
                total
                +
                row._value,
            0
        );


    const yieldValue =
        harvested
            ? production
                *
                1000
                /
                harvested
            : 0;


    const statesCount =
        new Set(
            totalRows
                .filter(
                    row =>
                        row._production
                        >
                        0
                )
                .map(
                    row =>
                        row._uf
                )
        ).size;


    const municipalities =
        productionMunicipality.map(
            row => ({

                ...row,

                _year:
                    number(
                        row.ano
                    ),

                _uf:
                    row.uf
                    ??
                    "-",

                _municipality:
                    row.municipio
                    ??
                    "-",

                _type:
                    productionType(
                        row
                    ),

                _production:
                    number(
                        pick(
                            row,
                            [
                                "production_t",
                                "producao_t",
                            ]
                        )
                    ),

            })
        );


    const municipalitiesCount =
        new Set(
            municipalities
                .filter(
                    row =>
                        row._year ===
                            latestYear
                        &&
                        normalize(
                            row._type
                        ).includes(
                            "TOTAL"
                        )
                        &&
                        row._production
                        >
                        0
                )
                .map(
                    row =>
                        row._municipality
                )
        ).size;


    app.innerHTML = `

        ${
            pageHeader(
                "PRODUÇÃO AGRÍCOLA",
                "A produção de café no Brasil",
                "Explore a evolução da produção brasileira, a presença do Arábica e do Canephora, produtividade, áreas cultivadas e a distribuição da cafeicultura entre estados e municípios."
            )
        }


        <section class="section">

            ${
                sectionHeader(
                    "Visão geral",
                    `Produção brasileira em ${latestYear}`,
                    "Principais indicadores da Produção Agrícola Municipal do IBGE."
                )
            }


            <div class="metric-grid">

                ${
                    metricCard(
                        "Produção nacional",
                        `${compact(production)} t`,
                        `Referência: ${latestYear}`
                    )
                }


                ${
                    metricCard(
                        "Rendimento médio",
                        `${
                            formatInteger(
                                yieldValue
                            )
                        } kg/ha`,
                        "Produção por área colhida"
                    )
                }


                ${
                    metricCard(
                        "Área colhida",
                        `${compact(harvested)} ha`,
                        `${compact(planted)} ha plantados`
                    )
                }


                ${
                    metricCard(
                        "Valor da produção",
                        brlCompact(
                            value
                            *
                            1000
                        ),
                        "Valor nominal informado pelo IBGE"
                    )
                }

            </div>


            <div style="height:18px"></div>


            <div class="metric-grid two">

                ${
                    metricCard(
                        "Estados produtores",
                        formatInteger(
                            statesCount
                        ),
                        `UFs com produção registrada em ${latestYear}`
                    )
                }


                ${
                    metricCard(
                        "Municípios produtores",
                        formatInteger(
                            municipalitiesCount
                        ),
                        `Municípios com produção registrada em ${latestYear}`
                    )
                }

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Evolução histórica",
                    "Como a produção mudou ao longo do tempo?"
                )
            }


            <div class="filters">

                <div class="field">

                    <label>
                        Tipo de café
                    </label>

                    <select id="production-type"></select>

                </div>


                <div class="field">

                    <label>
                        Indicador
                    </label>

                    <select id="production-metric">

                        <option value="_production">
                            Produção
                        </option>

                        <option value="_planted">
                            Área plantada
                        </option>

                        <option value="_harvested">
                            Área colhida
                        </option>

                        <option value="_value">
                            Valor da produção
                        </option>

                    </select>

                </div>

            </div>


            <div id="production-history"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Distribuição territorial",
                    "Onde o café brasileiro é produzido?"
                )
            }


            <div class="filters">

                <div class="field">

                    <label>
                        Ano
                    </label>

                    <select id="production-state-year"></select>

                </div>


                <div class="field">

                    <label>
                        Tipo de café
                    </label>

                    <select id="production-state-type"></select>

                </div>

            </div>


            <div id="production-state-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Produção municipal",
                    "Os maiores municípios produtores"
                )
            }


            <div class="filters">

                <div class="field">

                    <label>
                        Ano
                    </label>

                    <select id="production-municipality-year"></select>

                </div>


                <div class="field">

                    <label>
                        UF
                    </label>

                    <select id="production-municipality-uf"></select>

                </div>

            </div>


            <div id="production-municipality-chart"></div>

        </section>

    `;


    const types =
        uniqueValues(
            state,
            "_type"
        );


    const typeOptions =
        types.map(
            value => `

                <option>
                    ${escapeHtml(value)}
                </option>

            `
        ).join("");


    document.getElementById(
        "production-type"
    ).innerHTML =
        typeOptions;


    document.getElementById(
        "production-state-type"
    ).innerHTML =
        typeOptions;


    const yearOptions =
        [
            ...years,
        ]
            .sort(
                (
                    a,
                    b
                ) =>
                    b - a
            )
            .map(
                year => `

                    <option>
                        ${year}
                    </option>

                `
            )
            .join("");


    document.getElementById(
        "production-state-year"
    ).innerHTML =
        yearOptions;


    document.getElementById(
        "production-municipality-year"
    ).innerHTML =
        yearOptions;


    function updateHistory() {

        const type =
            document.getElementById(
                "production-type"
            ).value;


        const metric =
            document.getElementById(
                "production-metric"
            ).value;


        const annual =
            groupSum(
                state
                    .filter(
                        row =>
                            row._type ===
                            type
                    )
                    .map(
                        row => ({

                            ano:
                                row._year,

                            valor:
                                row[
                                    metric
                                ],

                        })
                    ),
                "ano",
                [
                    "valor",
                ]
            );


        document.getElementById(
            "production-history"
        ).innerHTML =
            renderLineChart(
                annual,
                {
                    x:
                        "ano",

                    y:
                        "valor",
                }
            );

    }


    function updateState() {

        const year =
            number(
                document.getElementById(
                    "production-state-year"
                ).value
            );


        const type =
            document.getElementById(
                "production-state-type"
            ).value;


        const filtered =
            state.filter(
                row =>
                    row._year ===
                    year
                    &&
                    row._type ===
                    type
                    &&
                    row._production
                    >
                    0
            );


        document.getElementById(
            "production-state-chart"
        ).innerHTML =
            renderBarChart(
                filtered,
                {
                    label:
                        "_uf",

                    value:
                        "_production",

                    format:
                        value =>
                            `${compact(value)} t`,
                }
            );

    }


    const municipalityYear =
        document.getElementById(
            "production-municipality-year"
        );


    const municipalityUf =
        document.getElementById(
            "production-municipality-uf"
        );


    function updateMunicipalityUfs() {

        const year =
            number(
                municipalityYear.value
            );


        municipalityUf.innerHTML =
            [
                "Todos",
                ...uniqueValues(
                    municipalities.filter(
                        row =>
                            row._year ===
                            year
                    ),
                    "_uf"
                ).sort(),
            ]
                .map(
                    value => `

                        <option>
                            ${escapeHtml(value)}
                        </option>

                    `
                )
                .join("");

    }


    function updateMunicipality() {

        const year =
            number(
                municipalityYear.value
            );


        const uf =
            municipalityUf.value;


        const filtered =
            municipalities.filter(
                row =>
                    row._year ===
                    year
                    &&
                    normalize(
                        row._type
                    ).includes(
                        "TOTAL"
                    )
                    &&
                    row._production
                    >
                    0
                    &&
                    (
                        uf ===
                        "Todos"
                        ||
                        row._uf ===
                        uf
                    )
            );


        document.getElementById(
            "production-municipality-chart"
        ).innerHTML =
            renderBarChart(
                filtered,
                {
                    label:
                        "_municipality",

                    value:
                        "_production",

                    format:
                        value =>
                            `${compact(value)} t`,
                }
            );

    }


    document.getElementById(
        "production-type"
    ).addEventListener(
        "change",
        updateHistory
    );


    document.getElementById(
        "production-metric"
    ).addEventListener(
        "change",
        updateHistory
    );


    document.getElementById(
        "production-state-year"
    ).addEventListener(
        "change",
        updateState
    );


    document.getElementById(
        "production-state-type"
    ).addEventListener(
        "change",
        updateState
    );


    municipalityYear.addEventListener(
        "change",
        () => {

            updateMunicipalityUfs();

            updateMunicipality();

        }
    );


    municipalityUf.addEventListener(
        "change",
        updateMunicipality
    );


    updateMunicipalityUfs();

    updateHistory();

    updateState();

    updateMunicipality();

}


/* ============================================================
   NCM
   ============================================================ */

function ncmDescription(
    code,
    row = {}
) {

    const sourceDescription =
        pick(
            row,
            [
                "ncm_descricao",
                "descricao_ncm",
                "descricao",
            ],
            null
        );


    if (
        sourceDescription
    ) {

        return sourceDescription;

    }


    const descriptions = {

        "09011110":
            "Café não torrado, não descafeinado, em grão",

        "09011190":
            "Outros cafés não torrados e não descafeinados",

        "09011200":
            "Café não torrado, descafeinado",

        "09012100":
            "Café torrado, não descafeinado",

        "09012200":
            "Café torrado, descafeinado",

        "21011110":
            "Café solúvel, mesmo descafeinado",

        "21011190":
            "Outros extratos, essências e concentrados de café",

        "21011200":
            "Preparações à base de café, extratos ou concentrados",

    };


    return (
        descriptions[
            String(
                code
            )
        ]
        ||
        "Categoria de café classificada pela NCM"
    );

}


/* ============================================================
   EXPORTAÇÃO
   ============================================================ */

async function renderExport() {

    const {
        exportKpis,
        exportCountry,
        exportState,
        exportProduct,
        exportMunicipality,
    } =
        await loadMany(
            [
                "exportKpis",
                "exportCountry",
                "exportState",
                "exportProduct",
                "exportMunicipality",
            ]
        );


    const kpis =
        exportKpis[
            0
        ]
        ||
        {};


    const countries =
        exportCountry.map(
            row => ({

                ...row,

                _year:
                    number(
                        row.ano
                    ),

                _country:
                    pick(
                        row,
                        [
                            "pais",
                            "country",
                        ],
                        "-"
                    ),

                _value:
                    number(
                        pick(
                            row,
                            [
                                "export_value_fob_usd",
                                "valor_fob_usd",
                                "valor_fob",
                            ]
                        )
                    ),

                _volume:
                    number(
                        pick(
                            row,
                            [
                                "export_volume_kg",
                                "volume_kg",
                                "kg_liquido",
                            ]
                        )
                    ),

            })
        );


    const years =
        uniqueValues(
            countries,
            "_year"
        )
            .sort(
                (
                    a,
                    b
                ) =>
                    a - b
            );


    const latestYear =
        Math.max(
            ...years
        );


    const annual =
        groupSum(
            countries.map(
                row => ({

                    ano:
                        row._year,

                    valor:
                        row._value,

                    volume:
                        row._volume,

                })
            ),
            "ano",
            [
                "valor",
                "volume",
            ]
        );


    annual.forEach(
        row => {

            row.media =
                row.volume
                    ? row.valor
                        /
                        row.volume
                    : 0;

        }
    );


    app.innerHTML = `

        ${
            pageHeader(
                "COMÉRCIO EXTERIOR",
                "O café brasileiro no mercado internacional",
                "Explore o valor e o volume das exportações brasileiras de café, seus principais destinos, categorias aduaneiras e a distribuição territorial dos exportadores."
            )
        }


        <section class="section">

            ${
                sectionHeader(
                    "Visão geral",
                    `Exportações brasileiras em ${
                        pick(
                            kpis,
                            [
                                "reference_year",
                                "export_reference_year",
                            ],
                            latestYear
                        )
                    }`,
                    "Principais indicadores do comércio exterior brasileiro de café."
                )
            }


            <div class="metric-grid">

                ${
                    metricCard(
                        "Valor FOB",
                        usdCompact(
                            pick(
                                kpis,
                                [
                                    "export_value_fob_usd",
                                ]
                            )
                        ),
                        "Valor das exportações"
                    )
                }


                ${
                    metricCard(
                        "Volume exportado",
                        `${
                            compact(
                                pick(
                                    kpis,
                                    [
                                        "export_volume_kg",
                                    ]
                                )
                            )
                        } kg`,
                        "Peso líquido exportado"
                    )
                }


                ${
                    metricCard(
                        "Valor médio FOB",
                        `US$ ${
                            formatDecimal(
                                number(
                                    pick(
                                        kpis,
                                        [
                                            "export_value_fob_usd",
                                        ]
                                    )
                                )
                                /
                                Math.max(
                                    number(
                                        pick(
                                            kpis,
                                            [
                                                "export_volume_kg",
                                            ]
                                        )
                                    ),
                                    1
                                ),
                                2
                            )
                        }/kg`,
                        "Valor FOB dividido pelo volume"
                    )
                }


                ${
                    metricCard(
                        "Destinos",
                        formatInteger(
                            pick(
                                kpis,
                                [
                                    "destination_countries",
                                    "destinations",
                                ],
                                new Set(
                                    countries
                                        .filter(
                                            row =>
                                                row._year ===
                                                latestYear
                                        )
                                        .map(
                                            row =>
                                                row._country
                                        )
                                ).size
                            )
                        ),
                        "Países de destino"
                    )
                }

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Evolução histórica",
                    "Como as exportações mudaram ao longo do tempo?"
                )
            }


            <div
                class="field"
                style="
                    max-width:
                        340px;
                "
            >

                <label>
                    Indicador
                </label>


                <select id="export-history-metric">

                    <option value="valor">
                        Valor FOB
                    </option>

                    <option value="volume">
                        Volume exportado
                    </option>

                    <option value="media">
                        Valor médio FOB/kg
                    </option>

                </select>

            </div>


            <div id="export-history"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Destinos",
                    "Para onde vai o café brasileiro?"
                )
            }


            <div
                class="field"
                style="
                    max-width:
                        340px;
                "
            >

                <label>
                    Ano
                </label>

                <select id="export-country-year"></select>

            </div>


            <div id="export-country-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Produtos",
                    "Categorias aduaneiras do café",
                    "Os produtos são agrupados segundo a Nomenclatura Comum do Mercosul — NCM."
                )
            }


            <div id="export-product-chart"></div>


            <div class="notice">

                A NCM é uma classificação utilizada
                no comércio exterior.

                Ela representa categorias aduaneiras,
                e não marcas ou produtos comerciais
                vendidos diretamente ao consumidor.

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Distribuição territorial",
                    "UFs associadas às exportações"
                )
            }


            <div id="export-state-chart"></div>


            <div class="notice">

                A UF está associada ao registro
                da operação de exportação e não deve
                ser interpretada automaticamente
                como origem agrícola do café.

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Municípios",
                    "Principais domicílios fiscais dos exportadores"
                )
            }


            <div id="export-municipality-chart"></div>


            <div class="notice">

                O município representa o domicílio
                fiscal do exportador, e não necessariamente
                o município onde o café foi produzido.

            </div>

        </section>

    `;


    document.getElementById(
        "export-country-year"
    ).innerHTML =
        [
            ...years,
        ]
            .sort(
                (
                    a,
                    b
                ) =>
                    b - a
            )
            .map(
                year => `

                    <option>
                        ${year}
                    </option>

                `
            )
            .join("");


    function updateExportHistory() {

        const metric =
            document.getElementById(
                "export-history-metric"
            ).value;


        document.getElementById(
            "export-history"
        ).innerHTML =
            renderLineChart(
                annual,
                {
                    x:
                        "ano",

                    y:
                        metric,
                }
            );

    }


    function updateCountries() {

        const year =
            number(
                document.getElementById(
                    "export-country-year"
                ).value
            );


        const grouped =
            groupSum(
                countries
                    .filter(
                        row =>
                            row._year ===
                            year
                    )
                    .map(
                        row => ({

                            pais:
                                row._country,

                            valor:
                                row._value,

                        })
                    ),
                "pais",
                [
                    "valor",
                ]
            );


        document.getElementById(
            "export-country-chart"
        ).innerHTML =
            renderBarChart(
                grouped,
                {
                    label:
                        "pais",

                    value:
                        "valor",

                    format:
                        usdCompact,
                }
            );

    }


    const products =
        groupSum(
            exportProduct
                .filter(
                    row =>
                        number(
                            row.ano
                        )
                        ===
                        latestYear
                )
                .map(
                    row => {

                        const code =
                            String(
                                row.ncm
                                ??
                                "-"
                            );


                        return {

                            produto:
                                `${code} — ${
                                    ncmDescription(
                                        code,
                                        row
                                    )
                                }`,

                            valor:
                                number(
                                    pick(
                                        row,
                                        [
                                            "export_value_fob_usd",
                                            "valor_fob_usd",
                                            "valor_fob",
                                        ]
                                    )
                                ),

                        };

                    }
                ),
            "produto",
            [
                "valor",
            ]
        );


    document.getElementById(
        "export-product-chart"
    ).innerHTML =
        renderBarChart(
            products,
            {
                label:
                    "produto",

                value:
                    "valor",

                format:
                    usdCompact,

                limit:
                    12,
            }
        );


    const states =
        groupSum(
            exportState
                .filter(
                    row =>
                        number(
                            row.ano
                        )
                        ===
                        latestYear
                )
                .map(
                    row => ({

                        uf:
                            row.uf
                            ??
                            "-",

                        valor:
                            number(
                                pick(
                                    row,
                                    [
                                        "export_value_fob_usd",
                                        "valor_fob_usd",
                                        "valor_fob",
                                    ]
                                )
                            ),

                    })
                ),
            "uf",
            [
                "valor",
            ]
        );


    document.getElementById(
        "export-state-chart"
    ).innerHTML =
        renderBarChart(
            states,
            {
                label:
                    "uf",

                value:
                    "valor",

                format:
                    usdCompact,
            }
        );


    const municipalities =
        groupSum(
            exportMunicipality
                .filter(
                    row =>
                        number(
                            row.ano
                        )
                        ===
                        latestYear
                )
                .map(
                    row => {

                        const municipality =
                            row.municipio
                            ??
                            "-";


                        const uf =
                            row.uf
                            ??
                            "-";


                        const label =
                            normalize(
                                municipality
                            ).endsWith(
                                ` - ${normalize(uf)}`
                            )
                                ? municipality
                                : `${municipality} - ${uf}`;


                        return {

                            municipio:
                                label,

                            valor:
                                number(
                                    pick(
                                        row,
                                        [
                                            "export_value_fob_usd",
                                            "valor_fob_usd",
                                            "valor_fob",
                                        ]
                                    )
                                ),

                        };

                    }
                ),
            "municipio",
            [
                "valor",
            ]
        );


    document.getElementById(
        "export-municipality-chart"
    ).innerHTML =
        renderBarChart(
            municipalities,
            {
                label:
                    "municipio",

                value:
                    "valor",

                format:
                    usdCompact,
            }
        );


    document.getElementById(
        "export-history-metric"
    ).addEventListener(
        "change",
        updateExportHistory
    );


    document.getElementById(
        "export-country-year"
    ).addEventListener(
        "change",
        updateCountries
    );


    updateExportHistory();

    updateCountries();

}


/* ============================================================
   Indústria
   ============================================================ */

function industryStatusLabel(
    value
) {

    const normalized =
        normalize(
            value
        );


    const mapping = {

        "1":
            "Nula",

        "01":
            "Nula",

        "NULA":
            "Nula",

        "2":
            "Ativa",

        "02":
            "Ativa",

        "ATIVA":
            "Ativa",

        "3":
            "Suspensa",

        "03":
            "Suspensa",

        "SUSPENSA":
            "Suspensa",

        "4":
            "Inapta",

        "04":
            "Inapta",

        "INAPTA":
            "Inapta",

        "8":
            "Baixada",

        "08":
            "Baixada",

        "BAIXADA":
            "Baixada",

    };


    return (
        mapping[
            normalized
        ]
        ??
        String(
            value
        )
    );

}


/* ============================================================
   INDÚSTRIA
   ============================================================ */

async function renderIndustry() {

    const {
        homeKpis,
        industryKpis,
        industryState,
        industryCnae,
        industryCompany,
        industryStatus,
    } =
        await loadMany(
            [
                "homeKpis",
                "industryKpis",
                "industryState",
                "industryCnae",
                "industryCompany",
                "industryStatus",
            ]
        );


    const home =
        homeKpis[
            0
        ]
        ||
        {};


    const kpis =
        industryKpis[
            0
        ]
        ||
        {};


    const states =
        industryState.filter(
            row =>
                normalize(
                    row.uf
                    ??
                    ""
                )
                !==
                "EX"
        );


    const statesCount =
        new Set(
            states.map(
                row =>
                    row.uf
            )
        ).size;


    let municipalitiesCount =
        states.reduce(
            (
                total,
                row
            ) =>
                total
                +
                number(
                    pick(
                        row,
                        [
                            "municipalities",
                            "municipality_count",
                            "municipalities_count",
                            "municipalities_with_establishments",
                            "municipios",
                            "municipios_count",
                            "municipios_com_estabelecimentos",
                        ],
                        0
                    )
                ),
            0
        );


    if (
        !municipalitiesCount
    ) {

        municipalitiesCount =
            number(
                pick(
                    kpis,
                    [
                        "municipalities",
                        "municipalities_count",
                        "municipalities_with_establishments",
                        "municipios",
                        "municipios_count",
                    ],
                    0
                )
            );

    }


    const establishments =
        number(
            pick(
                kpis,
                [
                    "establishments",
                    "industry_establishments",
                ]
            )
        );


    const active =
        number(
            pick(
                kpis,
                [
                    "active_establishments",
                ]
            )
        );


    const activeShare =
        establishments
            ? active
                /
                establishments
                *
                100
            : 0;


    const snapshot =
        pick(
            kpis,
            [
                "snapshot",
                "receita_snapshot",
            ],
            pick(
                home,
                [
                    "receita_snapshot",
                ],
                "-"
            )
        );


    app.innerHTML = `

        ${
            pageHeader(
                "INDÚSTRIA DO CAFÉ",
                "Quem transforma o café no Brasil",
                "Explore empresas, estabelecimentos, atividades econômicas e a distribuição territorial da indústria brasileira relacionada ao café."
            )
        }


        <section class="section">

            ${
                sectionHeader(
                    "Visão geral",
                    "A indústria do café em números",
                    "Empresas e estabelecimentos vinculados aos CNAEs selecionados para a cadeia industrial do café."
                )
            }


            <div class="metric-grid">

                ${
                    metricCard(
                        "Empresas",
                        formatInteger(
                            pick(
                                kpis,
                                [
                                    "companies",
                                    "industry_companies",
                                ]
                            )
                        ),
                        "CNPJs básicos identificados"
                    )
                }


                ${
                    metricCard(
                        "Estabelecimentos",
                        formatInteger(
                            establishments
                        ),
                        "Matrizes e filiais"
                    )
                }


                ${
                    metricCard(
                        "Estabelecimentos ativos",
                        formatInteger(
                            active
                        ),
                        `${
                            formatDecimal(
                                activeShare,
                                2
                            )
                        }% do total`
                    )
                }


                ${
                    metricCard(
                        "Estados",
                        formatInteger(
                            statesCount
                        ),
                        "UFs com estabelecimentos"
                    )
                }

            </div>


            <div style="height:18px"></div>


            <div class="metric-grid two">

                ${
                    metricCard(
                        "Municípios",
                        formatInteger(
                            municipalitiesCount
                        ),
                        "Municípios com estabelecimentos"
                    )
                }


                ${
                    metricCard(
                        "Snapshot",
                        snapshot,
                        "Referência da Receita Federal"
                    )
                }

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Conceitos",
                    "Empresa e estabelecimento não são a mesma coisa"
                )
            }


            <div class="notice">

                Uma empresa é identificada pelo seu
                <strong>CNPJ básico</strong>.

                Uma mesma empresa pode possuir diferentes
                estabelecimentos, como matriz e filiais,
                distribuídos em diferentes municípios
                ou estados.

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Situação cadastral",
                    "Como estão registrados os estabelecimentos?"
                )
            }


            <div id="industry-status"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Atividades econômicas",
                    "Em quais segmentos atua a indústria do café?"
                )
            }


            <div id="industry-cnae-chart"></div>


            <div class="notice">

                Um mesmo estabelecimento pode
                possuir mais de um CNAE relacionado
                ao café.

                Por isso, as contagens por CNAE
                não devem ser somadas para obter
                o número total de estabelecimentos.

            </div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Distribuição territorial",
                    "Onde está a indústria brasileira de café?"
                )
            }


            <div id="industry-state-chart"></div>

        </section>


        <div class="divider"></div>


        <section class="section">

            ${
                sectionHeader(
                    "Explorador",
                    "Explore as empresas da indústria",
                    "Digite pelo menos dois caracteres para pesquisar por razão social ou nome fantasia."
                )
            }


            <div
                class="field"
                style="
                    max-width:
                        600px;
                "
            >

                <label>
                    Buscar empresa
                </label>


                <input
                    id="industry-company-search"
                    type="search"
                    placeholder="Razão social ou nome fantasia..."
                >

            </div>


            <div
                id="industry-company-result"
                style="
                    margin-top:
                        18px;
                "
            ></div>

        </section>

    `;


    const statusRows =
        industryStatus.map(
            row => ({

                situacao:
                    industryStatusLabel(
                        pick(
                            row,
                            [
                                "situacao_cadastral",
                                "status",
                            ]
                        )
                    ),

                estabelecimentos:
                    number(
                        pick(
                            row,
                            [
                                "establishments",
                                "estabelecimentos",
                            ]
                        )
                    ),

            })
        );


    document.getElementById(
        "industry-status"
    ).innerHTML =
        renderDonut(
            statusRows,
            {
                label:
                    "situacao",

                value:
                    "estabelecimentos",
            }
        );


    const knownCnaes = {

        "1081301":
            "1081301 — Beneficiamento de café",

        "1081302":
            "1081302 — Torrefação e moagem de café",

        "1082100":
            "1082100 — Fabricação de produtos à base de café",

    };


    const cnaes =
        industryCnae.map(
            row => {

                const code =
                    String(
                        row.cnae
                        ??
                        "-"
                    );


                return {

                    atividade:
                        knownCnaes[
                            code
                        ]
                        ??
                        pick(
                            row,
                            [
                                "cnae_descricao",
                                "descricao",
                            ],
                            code
                        ),

                    estabelecimentos:
                        number(
                            pick(
                                row,
                                [
                                    "establishments",
                                    "estabelecimentos",
                                ]
                            )
                        ),

                };

            }
        );


    document.getElementById(
        "industry-cnae-chart"
    ).innerHTML =
        renderBarChart(
            cnaes,
            {
                label:
                    "atividade",

                value:
                    "estabelecimentos",

                limit:
                    10,
            }
        );


    const stateRows =
        states.map(
            row => ({

                uf:
                    row.uf
                    ??
                    "-",

                estabelecimentos:
                    number(
                        pick(
                            row,
                            [
                                "establishments",
                                "estabelecimentos",
                            ]
                        )
                    ),

            })
        );


    document.getElementById(
        "industry-state-chart"
    ).innerHTML =
        renderBarChart(
            stateRows,
            {
                label:
                    "uf",

                value:
                    "estabelecimentos",
            }
        );


    const companies =
        industryCompany.map(
            row => ({

                ...row,

                _name:
                    pick(
                        row,
                        [
                            "razao_social",
                            "empresa",
                        ],
                        "-"
                    ),

                _fantasy:
                    pick(
                        row,
                        [
                            "nome_fantasia",
                        ],
                        ""
                    ),

                _cnpj:
                    String(
                        pick(
                            row,
                            [
                                "cnpj_basico",
                            ],
                            "-"
                        )
                    ),

            })
        );


    function updateCompanies() {

        const search =
            normalize(
                document.getElementById(
                    "industry-company-search"
                ).value
            );


        if (
            search.length
            <
            2
        ) {

            document.getElementById(
                "industry-company-result"
            ).innerHTML = `

                <div class="notice">

                    Digite pelo menos
                    <strong>2 caracteres</strong>
                    para pesquisar uma empresa.

                </div>

            `;


            return;

        }


        const filtered =
            companies.filter(
                row => {

                    const content =
                        normalize(
                            `${
                                row._name
                            } ${
                                row._fantasy
                            }`
                        );


                    return content.includes(
                        search
                    );

                }
            );


        document.getElementById(
            "industry-company-result"
        ).innerHTML = `

            <div class="notice">

                <strong>
                    ${formatInteger(filtered.length)}
                </strong>

                empresas encontradas.

            </div>


            ${
                renderTable(
                    filtered,
                    [
                        {
                            label:
                                "CNPJ básico",

                            value:
                                "_cnpj",
                        },

                        {
                            label:
                                "Razão social",

                            value:
                                "_name",
                        },

                        {
                            label:
                                "Nome fantasia",

                            value:
                                "_fantasy",
                        },

                        {
                            label:
                                "Porte",

                            value:
                                row =>
                                    pick(
                                        row,
                                        [
                                            "porte_empresa",
                                            "porte",
                                        ],
                                        "-"
                                    ),
                        },

                        {
                            label:
                                "Estabelecimentos",

                            value:
                                row =>
                                    pick(
                                        row,
                                        [
                                            "establishments",
                                            "estabelecimentos",
                                        ],
                                        0
                                    ),

                            format:
                                formatInteger,
                        },

                        {
                            label:
                                "Ativos",

                            value:
                                row =>
                                    pick(
                                        row,
                                        [
                                            "active_establishments",
                                            "estabelecimentos_ativos",
                                        ],
                                        0
                                    ),

                            format:
                                formatInteger,
                        },
                    ]
                )
            }

        `;

    }


    document.getElementById(
        "industry-company-search"
    ).addEventListener(
        "input",
        updateCompanies
    );


    updateCompanies();

}


/* ============================================================
   Rotas
   ============================================================ */

const routes = {

    home:
        renderHome,

    qualidade:
        renderQuality,

    producao:
        renderProduction,

    exportacao:
        renderExport,

    industria:
        renderIndustry,

};


/* ============================================================
   Router
   ============================================================ */

async function router() {

    const route =
        window.location.hash
            .replace(
                "#",
                ""
            )
        ||
        "home";


    const render =
        routes[
            route
        ]
        ||
        routes.home;


    document.querySelectorAll(
        ".nav a"
    ).forEach(
        link => {

            const linkRoute =
                link
                    .getAttribute(
                        "href"
                    )
                    .replace(
                        "#",
                        ""
                    );


            link.classList.toggle(
                "active",
                linkRoute ===
                route
            );

        }
    );


    app.innerHTML = `

        <div class="loading">
            Carregando dados...
        </div>

    `;


    try {

        await render();


        window.scrollTo(
            {
                top:
                    0,

                behavior:
                    "instant",
            }
        );

    }

    catch (
        error
    ) {

        console.error(
            error
        );


        app.innerHTML = `

            <div class="error-box">

                <strong>
                    Não foi possível carregar a página.
                </strong>


                <p>
                    ${escapeHtml(error.message)}
                </p>


                <p>

                    Verifique se os arquivos JSON
                    estão na pasta

                    <code>
                        data/
                    </code>

                    e se a aplicação está sendo
                    executada por um servidor HTTP.

                </p>

            </div>

        `;

    }

}


/* ============================================================
   Menu Mobile
   ============================================================ */

window.addEventListener(
    "hashchange",
    router
);


document.getElementById(
    "menu-button"
).addEventListener(
    "click",
    event => {

        const nav =
            document.getElementById(
                "nav"
            );


        const opened =
            nav.classList.toggle(
                "open"
            );


        event.currentTarget.setAttribute(
            "aria-expanded",
            String(
                opened
            )
        );

    }
);


document.getElementById(
    "nav"
).addEventListener(
    "click",
    () => {

        document.getElementById(
            "nav"
        ).classList.remove(
            "open"
        );

    }
);


/* ============================================================
   Inicialização
   ============================================================ */

router();