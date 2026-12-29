import { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'
import { CONDOMINIOS } from '@/lib/condominios'
import { getImoveisParaSitemap } from '@/services/imoveis'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const imoveis = await getImoveisParaSitemap()

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/imoveis`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/condominios`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...CONDOMINIOS.map((condominio) => ({
      url: `${SITE_URL}/condominios/${condominio.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...imoveis.map((imovel) => ({
      url: `${SITE_URL}/imoveis/${imovel.slug}`,
      lastModified: new Date(imovel.updated_at),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
