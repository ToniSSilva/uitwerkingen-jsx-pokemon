import React, { useEffect, useMemo, useRef, useState } from "react";

const LIMIT = 20;

const styles = {
    page: {
        backgroundColor: "#f6c400",
        minHeight: "100vh",
        padding: "3rem 2rem",
    },

    // Perfect uitgelijnde grid: overal gelijke ruimte
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        maxWidth: "1300px",
        margin: "0 auto",
        gap: "2.5rem", // gelijke ruimte boven, onder, links en rechts
        justifyContent: "center",
        alignItems: "start",
    },

    // Compacte, luchtige kaarten met vaste breedte
    card: {
        background: "#fff",
        borderRadius: 0,
        border: "1px solid rgba(0,0,0,.08)",
        boxShadow: "0 8px 20px rgba(0,0,0,.12)",
        padding: "1.25rem",
        width: "220px",
        textAlign: "left",
        transition: "transform .15s ease, box-shadow .15s ease",
    },

    btnBase: {
        padding: "0.6rem 1rem",
        borderRadius: 8,
        border: "none",
        cursor: "pointer",
        fontWeight: 800,
        boxShadow: "0 2px 6px rgba(0,0,0,.15)",
        transition: "background .15s ease, color .15s ease",
    },
    btnGray: { background: "#e0e0e0", color: "#212121" },
    btnBlue: { background: "#0b4bb3", color: "#fff" },
    btnDisabled: { opacity: 0.55, cursor: "not-allowed" },

    titleH1: {
        textAlign: "center",
        fontSize: "3rem",
        lineHeight: 1.1,
        fontWeight: 900,
        letterSpacing: "1px",
        color: "#1b1b1b",
        textShadow: "0 2px 0 #ffd54f",
        marginBottom: "1.5rem",
    },
    cardName: {
        margin: "0 0 .75rem",
        textTransform: "lowercase",
        letterSpacing: "0.6px",
        fontSize: "1.15rem",
        fontWeight: 800,
        color: "#222",
    },
    labelRow: {
        margin: ".35rem 0",
        fontSize: "0.95rem",
        color: "#222",
        lineHeight: 1.35,
    },
    labelStrong: { fontWeight: 800, marginRight: 6 },
    badgesWrap: {
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        marginTop: ".35rem",
    },
    badge: {
        background: "#f3f5f7",
        border: "1px solid #e0e3e7",
        borderRadius: 8,
        padding: "5px 8px",
        fontSize: 12.5,
        color: "#222",
        textTransform: "lowercase",
    },
};

const PokemonList = () => {
    const [offset, setOffset] = useState(0);
    const [total, setTotal] = useState(0);
    const [pokemons, setPokemons] = useState([]);
    const [activeBtn, setActiveBtn] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const cacheRef = useRef(new Map());
    const controllerRef = useRef(null);

    const page = useMemo(() => Math.floor(offset / LIMIT) + 1, [offset]);
    const totalPages = useMemo(() => (total ? Math.ceil(total / LIMIT) : 0), [total]);

    useEffect(() => {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                if (cacheRef.current.has(offset)) {
                    setPokemons(cacheRef.current.get(offset));
                    return;
                }

                const listRes = await fetch(
                    `https://pokeapi.co/api/v2/pokemon?limit=${LIMIT}&offset=${offset}`,
                    { signal: controller.signal }
                );
                if (!listRes.ok) throw new Error("Netwerkfout");
                const list = await listRes.json();
                setTotal(list.count ?? 0);

                const details = await Promise.all(
                    (list.results || []).map(async (p) => {
                        const res = await fetch(p.url, { signal: controller.signal });
                        if (!res.ok) throw new Error("Netwerkfout");
                        const d = await res.json();

                        const image =
                            d?.sprites?.other?.["official-artwork"]?.front_default ||
                            d?.sprites?.front_default ||
                            d?.sprites?.other?.dream_world?.front_default ||
                            "";

                        return {
                            id: d?.id ?? `${p.name}-${offset}`,
                            name: d?.name ?? p.name,
                            image,
                            moves: Array.isArray(d?.moves) ? d.moves.length : 0,
                            weight: Number.isFinite(d?.weight) ? d.weight : 0,
                            abilities: (d?.abilities || []).map((a) => a?.ability?.name || ""),
                        };
                    })
                );

                cacheRef.current.set(offset, details);
                setPokemons(details);
            } catch (err) {
                if (err?.name !== "AbortError") {
                    console.error(err);
                    setError("Er is een fout opgetreden bij het ophalen van de Pokémon.");
                }
            } finally {
                setLoading(false);
            }
        };

        load();
        window.scrollTo({ top: 0, behavior: "smooth" });

        return () => controller.abort();
    }, [offset]);

    const handlePrev = () => {
        if (offset >= LIMIT) {
            setActiveBtn("prev");
            setOffset((o) => o - LIMIT);
        }
    };
    const handleNext = () => {
        if (offset + LIMIT < total) {
            setActiveBtn("next");
            setOffset((o) => o + LIMIT);
        }
    };

    const btnStyle = (key, disabled) => ({
        ...styles.btnBase,
        ...(activeBtn === key ? styles.btnBlue : styles.btnGray),
        ...(disabled ? styles.btnDisabled : null),
    });

    const fallbackImg =
        "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";

    return (
        <div style={styles.page}>
            <h1 style={styles.titleH1}>Pokémon</h1>

            <div style={{ textAlign: "center", marginTop: "0.6rem", marginBottom: "1.5rem" }}>
                <button
                    onClick={handlePrev}
                    disabled={offset === 0 || loading}
                    style={btnStyle("prev", offset === 0 || loading)}
                >
                    Vorige
                </button>
                <button
                    onClick={handleNext}
                    disabled={offset + LIMIT >= total || loading}
                    style={{ ...btnStyle("next", offset + LIMIT >= total || loading), marginLeft: 10 }}
                >
                    Volgende
                </button>
                <div style={{ marginTop: 10, fontWeight: 800, fontSize: "1.1rem" }}>
                    {totalPages ? `Pagina ${page} / ${totalPages}` : "\u00A0"}
                </div>
            </div>

            {loading && <p style={{ textAlign: "center" }}>Pokémons worden geladen…</p>}
            {error && (
                <p
                    style={{
                        color: "white",
                        background: "#d32f2f",
                        padding: "0.6rem 1rem",
                        borderRadius: 8,
                        textAlign: "center",
                        maxWidth: 720,
                        margin: "0 auto",
                    }}
                >
                    {error}
                </p>
            )}

            {/* Grid met gelijke afstand rondom elke kaart */}
            <div style={styles.grid}>
                {pokemons.map((pkm) => (
                    <article
                        key={`${pkm.id}-${pkm.name}`}
                        style={styles.card}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateY(-3px)";
                            e.currentTarget.style.boxShadow = "0 12px 26px rgba(0,0,0,.16)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,.12)";
                        }}
                    >
                        <h3 style={styles.cardName}>{pkm.name}</h3>

                        <div
                            style={{
                                display: "grid",
                                placeItems: "center",
                                height: 100,
                                marginBottom: ".85rem",
                            }}
                        >
                            <img
                                src={pkm.image || fallbackImg}
                                alt={pkm.name}
                                width={90}
                                height={90}
                                style={{ objectFit: "contain" }}
                                onError={(e) => {
                                    if (e.currentTarget.src !== fallbackImg) e.currentTarget.src = fallbackImg;
                                }}
                                loading="lazy"
                            />
                        </div>

                        <p style={styles.labelRow}>
                            <span style={styles.labelStrong}>Moves:</span>
                            {pkm.moves}
                        </p>
                        <p style={styles.labelRow}>
                            <span style={styles.labelStrong}>Weight:</span>
                            {pkm.weight}
                        </p>

                        <div style={{ marginTop: ".45rem" }}>
                            <div style={{ ...styles.labelStrong, fontSize: "1rem", marginBottom: ".35rem" }}>
                                Abilities:
                            </div>
                            <div style={styles.badgesWrap}>
                                {pkm.abilities.length ? (
                                    pkm.abilities.map((ability) => (
                                        <span key={ability} style={styles.badge}>
                      {ability}
                    </span>
                                    ))
                                ) : (
                                    <span style={{ opacity: 0.7 }}>—</span>
                                )}
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default PokemonList;
