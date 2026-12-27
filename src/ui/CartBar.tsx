import type { ConfiguratorState, PublicQuote, validateConfig } from "../core";
import type { CartResponse } from "../integration/api";
import type { CartStatus, SaveStatus } from "./store";
import { formatKg, formatMoney } from "./format";

type QuoteStatus = "idle" | "loading" | "ready" | "error";
type ValidationResult = ReturnType<typeof validateConfig>;

interface CartBarProps {
  mode?: "client" | "archetype";
  config: ConfiguratorState;
  quote: PublicQuote | null;
  quoteStatus: QuoteStatus;
  quoteError: string | null;
  validation: ValidationResult;
  cartStatus: CartStatus;
  cartError: string | null;
  cartResult: CartResponse | null;
  saveStatus?: SaveStatus;
  saveError?: string | null;
  onAddToCart: () => void;
  onSaveArchetype?: () => void;
  onDismiss: () => void;
  onDismissSave?: () => void;
}

export function CartBar({
  mode = "client",
  config,
  quote,
  quoteStatus,
  quoteError,
  validation,
  cartStatus,
  cartError,
  cartResult,
  saveStatus = "idle",
  saveError = null,
  onAddToCart,
  onSaveArchetype,
  onDismiss,
  onDismissSave,
}: CartBarProps) {
  const isArchetypeMode = mode === "archetype";
  const currency = quote?.currency ?? "EUR";
  const submitting = isArchetypeMode ? saveStatus === "submitting" : cartStatus === "submitting";
  const hasErrors = !validation.valid;
  const firstError = validation.errors[0]?.message;
  const activeError = isArchetypeMode ? saveError : cartError;
  const priceReady = quoteStatus === "ready" && Boolean(quote);
  const calculating = !isArchetypeMode && !priceReady && quoteStatus !== "error";

  return (
    <footer
      className={`cart-bar${isArchetypeMode ? " cart-bar--archetype" : ""}`}
      aria-label={isArchetypeMode ? "Guardar arquetipo" : "Precio y carrito"}
    >
      <div className="cart-bar__inner">
        <div className="cart-bar__summary">
          <span className="cart-bar__eyebrow">
            {isArchetypeMode ? "Definición visual del arquetipo" : "Precio final sin impuestos"}
          </span>
          <div className="cart-bar__price-row">
            <strong className="cart-bar__price">
              {calculating ? "Calculando…" : quote ? formatMoney(quote.totalCents, currency) : "—"}
            </strong>
            <span className="cart-bar__meta">
              {quote ? formatKg(quote.weightKg) : "—"} · {config.params.interior.drawersCount}{" "}
              {config.params.interior.drawersCount === 1 ? "cajón" : "cajones"}
            </span>
          </div>
          <span className="cart-bar__fine">
            {isArchetypeMode
              ? "Se guardan las medidas, el interior, los materiales y la referencia visual en el arquetipo de Odoo."
              : "Incluye materiales, herrajes, armado y acabados. Impuestos y envío se calculan en el checkout."}
          </span>
        </div>

        <div className="cart-bar__action">
          {isArchetypeMode && saveStatus === "success" ? (
            <div className="cart-success" role="status">
              <div className="cart-success__text">
                <strong>Arquetipo guardado</strong>
                <span>Configuración y referencia visual actualizadas en Odoo.</span>
              </div>
              <button type="button" className="btn btn--ghost btn--small" onClick={onDismissSave}>
                Seguir editando
              </button>
            </div>
          ) : !isArchetypeMode && cartStatus === "success" && cartResult ? (
            <div className="cart-success" role="status">
              <div className="cart-success__text">
                <strong>Añadido al carrito</strong>
                {cartResult.orderName && <span>Pedido {cartResult.orderName}</span>}
              </div>
              <a className="btn btn--primary" href={cartResult.cartUrl}>
                Ver carrito →
              </a>
              <button type="button" className="btn btn--ghost btn--small" onClick={onDismiss}>
                Seguir configurando
              </button>
            </div>
          ) : (
            <>
              {(activeError || quoteError || (hasErrors && firstError)) && (
                <p className="cart-bar__error" role="alert">
                  {activeError ?? quoteError ?? firstError}
                </p>
              )}
              <div className="cart-bar__buttons">
                {!isArchetypeMode && cartStatus === "error" && (
                  <span className="cart-bar__retry">Se reintentará con la misma clave de idempotencia.</span>
                )}
                {isArchetypeMode && saveStatus === "error" && (
                  <span className="cart-bar__retry">
                    Se guardará de nuevo la configuración y la referencia visual del arquetipo.
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn--primary btn--cart"
                  disabled={submitting || hasErrors || (!isArchetypeMode && !priceReady)}
                  onClick={isArchetypeMode ? onSaveArchetype : onAddToCart}
                >
                  {isArchetypeMode
                    ? submitting
                      ? "Guardando arquetipo…"
                      : saveStatus === "error"
                        ? "Reintentar guardar arquetipo"
                        : hasErrors
                          ? "Revisa la configuración"
                          : "Guardar arquetipo"
                    : submitting
                      ? "Añadiendo al carrito…"
                      : cartStatus === "error"
                        ? "Reintentar añadir al carrito"
                        : hasErrors
                          ? "Revisa la configuración"
                          : calculating
                            ? "Calculando precio…"
                            : "Añadir al carrito"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
