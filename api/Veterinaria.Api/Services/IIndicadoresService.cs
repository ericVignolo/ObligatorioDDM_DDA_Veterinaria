using Veterinaria.Api.DTOs;

namespace Veterinaria.Api.Services;

public interface IIndicadoresService
{
    Task<Resultado<IndicadoresDto>> CalcularAsync(DateOnly? dia, DateOnly? desde, DateOnly? hasta);
}
