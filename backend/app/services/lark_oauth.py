import logging
import httpx
from typing import Optional, Dict, Any

# Logger configuration
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LarkAuth:
    def __init__(self, app_id: str, app_secret: str, feishu_host: str):
        self.app_id = app_id
        self.app_secret = app_secret
        self.feishu_host = feishu_host
        self._app_access_token = ""
        self._user_access_token = ""

        # URIs
        self.USER_ACCESS_TOKEN_URI = "/open-apis/authen/v1/access_token"
        self.APP_ACCESS_TOKEN_URI = "/open-apis/auth/v3/app_access_token/internal"
        self.USER_INFO_URI = "/open-apis/authen/v1/user_info"

    @property
    def user_access_token(self):
        return self._user_access_token

    @property
    def app_access_token(self):
        return self._app_access_token

    def _gen_url(self, uri: str) -> str:
        return f"{self.feishu_host}{uri}"

    async def authorize_app_access_token(self):
        """
        Get app_access_token from Lark/Feishu
        """
        url = self._gen_url(self.APP_ACCESS_TOKEN_URI)
        req_body = {"app_id": self.app_id, "app_secret": self.app_secret}
        
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=req_body)
            self._check_error_response(response)
            data = response.json()
            self._app_access_token = data.get("app_access_token")
            # expire_in = data.get("expire") 
            # TODO: Handle token expiration and caching

    async def authorize_user_access_token(self, code: str):
        """
        Get user_access_token using authorization code
        """
        # Ensure we have app access token first
        if not self.app_access_token:
            await self.authorize_app_access_token()

        url = self._gen_url(self.USER_ACCESS_TOKEN_URI)
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.app_access_token}",
        }
        req_body = {
            "grant_type": "authorization_code",
            "code": code
        }

        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=req_body)
            self._check_error_response(response)
            data = response.json().get("data", {})
            self._user_access_token = data.get("access_token")
            return self._user_access_token

    async def get_user_info(self) -> Dict[str, Any]:
        """
        Get user info using existing user_access_token
        """
        url = self._gen_url(self.USER_INFO_URI)
        headers = {
            "Authorization": f"Bearer {self.user_access_token}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers)
            self._check_error_response(response)
            return response.json().get("data", {})

    @staticmethod
    def _check_error_response(response: httpx.Response):
        if response.status_code != 200:
            response.raise_for_status()
        
        response_dict = response.json()
        code = response_dict.get("code", -1)
        if code != 0:
            logger.error(f"Lark API Error: {response_dict}")
            raise Exception(f"Lark API Error {code}: {response_dict.get('msg')}")
