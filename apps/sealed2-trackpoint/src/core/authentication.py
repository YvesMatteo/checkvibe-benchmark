from rest_framework.authentication import TokenAuthentication


class BearerTokenAuthentication(TokenAuthentication):
    """DRF tokens, but sent as `Authorization: Bearer <key>` like every other API."""

    keyword = "Bearer"
