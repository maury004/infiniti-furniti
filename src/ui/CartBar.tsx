import type { buildBom, ConfiguratorState, validateConfig } from "../core";
import type { CartResponse } from "../integration/api";
import type { CartStatus } from "./store";
import { formatKg, formatMoney } from "./format";

type Bom = ReturnType<typeof buildBom>;
type ValidationResult = ReturnType<typeof validateConfig>;

interface CartBarProps {
  config: ConfiguratorState;
  bom: Bom;
  validation: ValidationResult;
  cartStatus: CartStatus;
  cartError: string | null;
  cartResult: CartResponse | null;
  onAddToCart: () => void;
  onDismiss: () => void;
}

export function CartBar({
  config,
  bom,
  validation,
  cartStatus,
  cartError,
  cartResult,
  onAddToCart,
  onDismiss,
}: CartBarProps) {
  const { totals } = bom;
  const currency = totals.currency;
  const submitting = cartStatus === "submitting";
  const hasErrors = !validation.valid;
  const firstError = validation.errors[0]?.message;

  return (
    <footer className="cart-bar" aria-label="Precio y carrito">
      <div className="cart-bar__inner">
        <div className="cart-bar__summary">
          <span className="cart-bar__eyebrow">Precio orientativo sin impuestos</span>
          <div className="cart-bar__price-row">
            <strong className="cart-bar__price">{formatMoney(totals.totalCents, currency)}</strong>
            <span className="cart-bar__meta">
              {formatKg(totals.weightKg)} · {bom.panelCount} piezas · {config.interior.drawersCount}{" "}
              {config.interior.drawersCount === 1 ? "cajón" : "cajones"}
            </span>
          </div>
          <span className="cart-bar__fine">
            El servidor recalcula el importe con el catálogo de Odoo; impuestos en el checkout.
          </span>
        </div>

        <div className="cart-bar__action">
          {cartStatus === "success" && cartResult ? (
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
              {(cartError || (hasErrors && firstError)) && (
                <p className="cart-bar__error" role="alert">
                  {cartError ?? firstError}
                </p>
              )}
              <div className="cart-bar__buttons">
                {cartStatus === "error" && (
                  <span className="cart-bar__retry">Se reintentará con la misma clave de idempotencia.</span>
                )}
                <button
                  type="button"
                  className="btn btn--primary btn--cart"
                  disabled={submitting || hasErrors}
                  onClick={onAddToCart}
                >
                  {submitting
                    ? "Añadiendo al carrito…"
                    : cartStatus === "error"
                      ? "Reintentar añadir al carrito"
                      : hasErrors
                        ? "Revisa la configuración"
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
