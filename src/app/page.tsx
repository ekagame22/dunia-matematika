import Game from '@/shell/AppShell';

// Data terstruktur JSON-LD untuk mesin pencari (Optimasi teknis & SEO):
// - WebSite                : identitas situs
// - EducationalOrganization : platform pendidikan
function JsonLd() {
  const site = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': '#website',
        name: 'Dunia Matematika',
        description:
          'Platform belajar matematika SMP kelas 7, 8, dan 9: materi, rumus penting, contoh soal, serta latihan & ulangan dengan penilaian otomatis.',
        inLanguage: 'id-ID',
      },
      {
        '@type': 'EducationalOrganization',
        '@id': '#org',
        name: 'Dunia Matematika',
        description:
          'Platform belajar matematika untuk siswa SMP Indonesia dengan materi, latihan & ulangan, dan penilaian otomatis.',
        areaServed: 'ID',
        educationalLevel: 'SMP / Junior High School',
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(site) }}
    />
  );
}

export default function Page() {
  return (
    <>
      <JsonLd />
      <Game />
    </>
  );
}
