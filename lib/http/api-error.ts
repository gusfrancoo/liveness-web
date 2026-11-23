import axios from "axios";

export function getApiStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function getApiErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return "Não foi possível concluir a solicitação. Tente novamente.";
  }

  if (!error.response) {
    return "Não foi possível conectar à API. Verifique sua conexão e tente novamente.";
  }

  switch (error.response.status) {
    case 400:
      return "Verifique os dados informados e tente novamente.";
    case 401:
      return "Email ou senha inválidos.";
    case 403:
      return "Sua conta não tem permissão para consultar o perfil.";
    case 429:
      return "Muitas tentativas. Aguarde um pouco antes de tentar novamente.";
    default:
      return "Não foi possível concluir a solicitação. Tente novamente.";
  }
}
