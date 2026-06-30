import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { UserLocation } from '../../users/users.schema';

interface WeatherApiCondition {
  text: string;
  code: number;
}

interface WeatherApiCurrentResponse {
  location: { name: string };
  current: {
    temp_c: number;
    condition: WeatherApiCondition;
    wind_kph: number;
    gust_kph: number;
  };
}

export interface WeatherData {
  city: string;
  temperature: number;
  condition: string;
  windSpeed: number;
  description: string;
  conditionCode: number;
}

/** WeatherAPI.com thunderstorm / extreme condition codes */
const SEVERE_CONDITION_CODES = new Set([
  1087, 1114, 1117, 1192, 1195, 1273, 1276, 1279, 1282,
]);

@Injectable()
export class WeatherService {
  private readonly apiKey = process.env.WEATHERAPI_API_KEY ?? '';
  private readonly baseUrl = 'https://api.weatherapi.com/v1/current.json';

  constructor(private readonly httpService: HttpService) {}

  async getCurrentWeather(location: UserLocation): Promise<WeatherData> {
    const q = `${location.lat},${location.lon}`;
    const url = `${this.baseUrl}?key=${this.apiKey}&q=${encodeURIComponent(q)}`;

    const response = await firstValueFrom(
      this.httpService.get<WeatherApiCurrentResponse>(url),
    );

    const data = response.data;
    const windSpeedMps = data.current.wind_kph / 3.6;

    return {
      city: data.location.name || location.city,
      temperature: Math.round(data.current.temp_c),
      condition: data.current.condition.text,
      windSpeed: Math.round(windSpeedMps * 10) / 10,
      description: data.current.condition.text,
      conditionCode: data.current.condition.code,
    };
  }

  // ASSUMPTION: severe = wind > 15 m/s OR WeatherAPI thunderstorm/extreme codes
  isSevereWeather(data: WeatherData): boolean {
    if (data.windSpeed > 15) {
      return true;
    }

    return SEVERE_CONDITION_CODES.has(data.conditionCode);
  }

  formatDailyMessage(data: WeatherData): string {
    return (
      `Good morning! Here's your weather update for ${data.city}:\n` +
      `Temperature: ${data.temperature}°C\n` +
      `Condition: ${data.condition}\n` +
      `Wind: ${data.windSpeed} m/s`
    );
  }

  formatSevereMessage(data: WeatherData): string {
    return (
      `⚠️ Severe weather alert for ${data.city}!\n` +
      `Condition: ${data.condition}\n` +
      `Wind speed: ${data.windSpeed} m/s\n` +
      `Please take precautions.`
    );
  }

  formatStatusMessage(data: WeatherData): string {
    return (
      `Current weather in ${data.city}:\n` +
      `Temperature: ${data.temperature}°C\n` +
      `Condition: ${data.condition}\n` +
      `Wind: ${data.windSpeed} m/s`
    );
  }
}
