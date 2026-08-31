import { Home, Star, TrendingUp } from "lucide-react";

import { StarRating } from "../../../components/StarRating";
import { resolveMediaUrl } from "../../../../lib/api-base";
import { useAppTheme } from "../../../../theme/useAppTheme";
import type { AgentReview } from "../../agents/services/agents.service";

type ProfileReviewsSectionProps = {
  reviews: AgentReview[];
  reviewsLoading: boolean;
  hasMore: boolean;
  loadMore: () => void;
  averageRating: number;
  totalReviews: number;
};

export function ProfileReviewsSection({
  reviews,
  reviewsLoading,
  hasMore,
  loadMore,
  averageRating,
  totalReviews,
}: ProfileReviewsSectionProps) {
  const colors = useAppTheme();

  return (
    <div
      style={{
        background: "white",
        borderRadius: 20,
        padding: "24px",
        border: "1.5px solid #e5e5ea",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 700,
            color: "#1a1a1a",
            fontFamily: "'Sora', sans-serif",
          }}
        >
          Reseñas
        </h3>
        {totalReviews > 0 && (
          <StarRating
            rating={averageRating}
            totalReviews={totalReviews}
            size={13}
            compact={true}
          />
        )}
      </div>

      {reviewsLoading && reviews.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                background: "#f5f5f7",
                borderRadius: 14,
                padding: "16px",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background: "#e5e5ea",
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      height: 12,
                      background: "#e5e5ea",
                      borderRadius: 6,
                      width: "60%",
                      marginBottom: 6,
                    }}
                  />
                  <div
                    style={{
                      height: 10,
                      background: "#e5e5ea",
                      borderRadius: 6,
                      width: "40%",
                    }}
                  />
                </div>
              </div>
              <div
                style={{
                  height: 10,
                  background: "#e5e5ea",
                  borderRadius: 6,
                  width: "80%",
                }}
              />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "32px 16px",
          }}
        >
          <TrendingUp
            size={40}
            color="#d1d1d6"
            style={{ margin: "0 auto 12px" }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 14,
              color: "#9a9aa0",
              lineHeight: 1.5,
            }}
          >
            Todavía no tenés reseñas.
            <br />
            ¡Trabajá con propietarios para empezar a construir tu reputación!
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {reviews.map((review) => {
            const reviewerName =
              [review.reviewer_first_name, review.reviewer_last_name]
                .filter(Boolean)
                .join(" ") || "Usuario";
            const avatarUrl = review.reviewer_avatar_url
              ? resolveMediaUrl(review.reviewer_avatar_url)
              : null;
            const dateLabel = new Date(review.created_at).toLocaleDateString(
              "es-AR",
              { day: "numeric", month: "short", year: "numeric" },
            );

            return (
              <div
                key={review.id}
                style={{
                  background: "#f5f5f7",
                  borderRadius: 14,
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    marginBottom: review.comment ? 10 : 0,
                  }}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={reviewerName}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        objectFit: "cover",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: colors.lightBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          color: colors.primary,
                        }}
                      >
                        {reviewerName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: "#1a1a1a",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {reviewerName}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: "#9a9aa0",
                          flexShrink: 0,
                        }}
                      >
                        {dateLabel}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={12}
                          color="#f59e0b"
                          fill={n <= review.rating ? "#f59e0b" : "none"}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {review.comment && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      color: "#3a3a3c",
                      lineHeight: 1.55,
                    }}
                  >
                    {review.comment}
                  </p>
                )}

                {review.property_title && (
                  <div
                    style={{
                      marginTop: 8,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: colors.lightBg,
                      padding: "3px 8px",
                      borderRadius: 6,
                    }}
                  >
                    <Home size={11} color={colors.primary} />
                    <span
                      style={{
                        fontSize: 11,
                        color: colors.primary,
                        fontWeight: 500,
                      }}
                    >
                      {review.property_title}
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <button
              onClick={loadMore}
              disabled={reviewsLoading}
              style={{
                width: "100%",
                background: "none",
                border: `1.5px solid ${colors.primary}30`,
                borderRadius: 12,
                padding: "12px",
                color: colors.primary,
                fontSize: 14,
                fontWeight: 600,
                cursor: reviewsLoading ? "not-allowed" : "pointer",
                opacity: reviewsLoading ? 0.6 : 1,
              }}
            >
              {reviewsLoading ? "Cargando..." : "Ver más reseñas"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
