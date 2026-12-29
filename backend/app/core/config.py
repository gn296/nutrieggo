import os
from functools import lru_cache
from typing import Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    environment: Literal["local", "test", "staging", "production"] = "local"
    database_url: str
    allowed_origins: str = "http://localhost:5173,http://localhost:4173"
    site_url: str = "http://localhost:4173"

    # The header our host fills with the visitor's address. Empty: use the connection itself.
    client_ip_header: str = ""
    build_api_key: str = ""

    # The key file's text, as downloaded or as base64.
    firebase_service_account: str = ""
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""
    cloudinary_folder: str = "snf/dev"
    brevo_api_key: str = ""
    email_sender: str = ""
    turnstile_secret_key: str = ""
    cloudflare_deploy_hook_url: str = ""

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, value: str) -> str:
        # Neon gives postgresql://, SQLAlchemy needs to be told which driver to use.
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def is_online(self) -> bool:
        """Staging is the test site: online and just as strict, but it may show sample content."""
        return self.environment in ("staging", "production")

    @model_validator(mode="after")
    def safe_online(self):
        if not self.is_online:
            return self
        if os.environ.get("FIREBASE_AUTH_EMULATOR_HOST"):
            # The emulator accepts tokens that nobody signed.
            raise ValueError("FIREBASE_AUTH_EMULATOR_HOST must never be set online")
        needed = ["client_ip_header", "build_api_key", "firebase_service_account"]
        if self.is_production:  # the test site can start without these, and adds them one by one
            needed += [
                "cloudinary_cloud_name", "cloudinary_api_key", "cloudinary_api_secret", "brevo_api_key",
                "email_sender", "turnstile_secret_key", "cloudflare_deploy_hook_url",
            ]
        missing = [name.upper() for name in needed if not getattr(self, name)]
        if missing:
            raise ValueError(f"Missing in {self.environment}: " + ", ".join(missing))
        if any(o == "*" or not o.startswith("https://") or "localhost" in o for o in self.origins):
            raise ValueError("ALLOWED_ORIGINS must list only https addresses online")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
