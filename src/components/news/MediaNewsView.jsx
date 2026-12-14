import React, { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';

// 2026년 4월호 기본 리포트 데이터 (Firestore 미연동 시에도 즉시 렌더링)
const DEFAULT_APRIL_REPORT = {
  issueMonth: '2026년 4월호',
  subTitle: '라이프스테이지 × 연령별 채널·프로그램·시간대 통합 분석',
  keyTakeaway:
    '40대 이상(40+)이 B tv 실시간 시청의 83.7%를 점유합니다. 전 연령 공통 저녁 20~22시 피크 — B tv는 구매력 핵심 세대 40+의 미디어입니다.',
  metrics: {
    targetShare40Plus: '83.7%',
    targetShareSub: '50대 26.9% · 40대 23.1% · 60대 21.9%',
    hotdealShare40Plus: '81.3%',
    hotdealShareSub: '50대 27.8% · 60대 28.5% 핫딜 주도',
    topChannelAll: 'MBC Every1',
    topChannelSub: '10대~70대 전 연령 시청 1위',
    topProgramAll: '21세기 대군부인',
    topProgramSub: 'MBC Every1 · 전 연령 합산 기준'
  },
  ageShares: [
    { age: '10대이하', share: 0.8, peak: '21~22시', isCore: false },
    { age: '20대', share: 3.2, peak: '21~22시', isCore: false },
    { age: '30대', share: 11.9, peak: '21~22시', isCore: false },
    { age: '40대', share: 23.1, peak: '21~22시', isCore: true },
    { age: '50대', share: 26.9, peak: '21~22시', isCore: true },
    { age: '60대', share: 21.9, peak: '21~22시', isCore: true },
    { age: '70대', share: 9.6, peak: '20~21시', isCore: true },
    { age: '80대이상', share: 2.6, peak: '20~21시', isCore: true }
  ],
  timeDistributions: [
    { age: '40대', daySum: 48.4, evening: 33.0, night: 18.7 },
    { age: '50대', daySum: 47.4, evening: 34.1, night: 18.4 },
    { age: '60대', daySum: 48.2, evening: 33.4, night: 18.4 },
    { age: '70대', daySum: 49.5, evening: 33.0, night: 17.6 },
    { age: '80대이상', daySum: 51.1, evening: 32.1, night: 16.8 }
  ],
  genreShares: [
    { age: '40대', news: 16.9, entDrama: 32.1, etc: 51.0 },
    { age: '50대', news: 19.3, entDrama: 28.1, etc: 52.6 },
    { age: '60대', news: 25.5, entDrama: 22.1, etc: 52.4 },
    { age: '70대', news: 27.0, entDrama: 18.5, etc: 54.5 },
    { age: '80대이상', news: 22.4, entDrama: 17.8, etc: 59.8 }
  ],
  hotdealStats: [
    { age: '10대이하', share: 0.7, users: '-', isCore: false },
    { age: '20대', share: 2.6, users: '-', isCore: false },
    { age: '30대', share: 7.3, users: '-', isCore: false },
    { age: '40대', share: 16.8, users: '24,757명', isCore: true },
    { age: '50대', share: 27.8, users: '41,010명', isCore: true },
    { age: '60대', share: 28.5, users: '42,021명', isCore: true },
    { age: '70대', share: 12.9, users: '19,033명', isCore: true },
    { age: '80대이상', share: 3.3, users: '4,865명', isCore: true }
  ],
  recommendedSectors: [
    {
      ageGroup: '40대',
      sector1: '보험·연금·IRP',
      sector2: '스마트가전·식품',
      channels: 'MBC Every1 / MBC',
      timeSlots: '저녁 20~22시 (피크) / 오전 06~12시'
    },
    {
      ageGroup: '50대',
      sector1: '건강기능식품·웰니스',
      sector2: '금융·여행·패션',
      channels: 'MBC Every1 / YTN',
      timeSlots: '저녁 20~22시 (피크) / 오후 12~18시'
    },
    {
      ageGroup: '60대',
      sector1: '여행·레저·패션',
      sector2: '식품·홈케어',
      channels: 'KBS1 / YTN / MBC Every1',
      timeSlots: '저녁 20~22시 (피크) / 오전 06~12시'
    },
    {
      ageGroup: '70대',
      sector1: '의료기기·건강식품',
      sector2: '여행·보험',
      channels: 'KBS1 / YTN / 연합뉴스TV',
      timeSlots: '저녁 20~21시 (피크) / 오전 06~12시'
    },
    {
      ageGroup: '80대이상',
      sector1: '의료·요양·건강관리',
      sector2: '생활용품·식품',
      channels: 'KBS1 / 연합뉴스TV',
      timeSlots: '저녁 20~21시 (피크) / 오전·오후 균등'
    }
  ]
};

const SLIDE_TABS = [
  { id: 0, code: 'SLIDE 01', short: '01 핵심요약', title: '이달의 핵심 요약 & 4대 지표' },
  { id: 1, code: 'SLIDE 02', short: '02 연령점유', title: '01. 연령대별 시청 점유율 — 40대 이상이 주도' },
  { id: 2, code: 'SLIDE 03', short: '03 시간분포', title: '02. 시청시간대 분포 — 비피크에도 40+가 있다' },
  { id: 3, code: 'SLIDE 04', short: '04 채널·장르', title: '03~06. 선호 채널·프로그램 & 장르 수렴 분석' },
  { id: 4, code: 'SLIDE 05', short: '05 핫딜분석', title: '07~08. B tv 핫딜 채널 이용 분석 (40+ 81.3%)' },
  { id: 5, code: 'SLIDE 06', short: '06 업종매핑', title: '09. 핵심 추천 광고 업종 × 연령 매핑' }
];

function BriefingSlidePlayer({ report }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [slideDurationSec, setSlideDurationSec] = useState(7); // 기본 장표당 7초 (총 약 42초)
  const [progress, setProgress] = useState(0);

  const totalSlides = SLIDE_TABS.length;

  useEffect(() => {
    setProgress(0);
  }, [currentSlide, slideDurationSec]);

  // 자동 재생 타이머 (100ms 단위 게이지 업데이트)
  useEffect(() => {
    if (!isPlaying) return;

    const tickMs = 100;
    const totalMs = slideDurationSec * 1000;
    const stepPercent = (tickMs / totalMs) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev + stepPercent >= 100) {
          setCurrentSlide((s) => (s + 1) % totalSlides);
          return 0;
        }
        return prev + stepPercent;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [isPlaying, slideDurationSec, totalSlides]);

  // 키보드 좌우 화살표 슬라이드 이동 지원
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowLeft') {
        setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
        setProgress(0);
      } else if (e.key === 'ArrowRight') {
        setCurrentSlide((prev) => (prev + 1) % totalSlides);
        setProgress(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalSlides]);

  const handlePrev = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    setProgress(0);
  };

  const handleNext = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
    setProgress(0);
  };

  const handleSelectSlide = (idx) => {
    setCurrentSlide(idx);
    setProgress(0);
  };

  return (
    <div className="bg-slate-950 border-2 border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
      {/* 1. 대형 AUTO BRIEFING 시어터 헤더 배너 */}
      <div className="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-950 border-b border-emerald-500/30 px-6 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          {/* 프레젠테이션 스크린 아이콘 박스 */}
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400/50 flex flex-col items-center justify-center shrink-0 shadow-lg shadow-emerald-500/10">
            <span className="text-2xl leading-none">📽️</span>
            <span className="text-[9px] font-black text-emerald-300 tracking-tighter mt-1">SLIDE</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 bg-emerald-500 text-slate-950 font-black text-sm sm:text-base md:text-lg px-3.5 py-1 rounded-xl tracking-wider uppercase shadow-md shadow-emerald-500/20">
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-slate-950 ${
                    isPlaying ? 'animate-ping' : ''
                  }`}
                />
                <span>AUTO BRIEFING</span>
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-amber-300 bg-amber-500/15 border border-amber-400/40 px-3 py-1 rounded-xl">
                {report.issueMonth}
              </span>
              <span className="hidden sm:inline-block text-xs font-bold text-slate-400">
                · 자동 재생 프레젠테이션 (총 {totalSlides}장)
              </span>
            </div>

            <h1 className="text-base sm:text-lg md:text-xl font-black text-white mt-2 tracking-tight">
              B tv 매체소식 핵심 브리핑 슬라이드쇼
            </h1>
          </div>
        </div>

        {/* 우측 컨트롤 패널 (속도 조절 + 재생/일시정지 + 이전/다음) */}
        <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
          {/* 슬라이드 체류 시간 선택 */}
          <div className="flex items-center bg-slate-950 border border-slate-700 rounded-xl p-1 text-xs font-bold">
            <span className="text-[11px] text-slate-400 px-2 hidden sm:inline">전환속도</span>
            {[5, 7, 10].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSlideDurationSec(sec)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  slideDurationSec === sec
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sec}초
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition flex items-center space-x-1.5 border shadow-sm ${
              isPlaying
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-300 hover:bg-amber-500/30'
                : 'bg-emerald-500 border-emerald-300 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            <span>{isPlaying ? '⏸' : '▶'}</span>
            <span>{isPlaying ? '일시정지' : '슬라이드 재생'}</span>
          </button>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={handlePrev}
              className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-700 transition"
              title="이전 슬라이드 (←)"
            >
              ◀ 이전
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-700 transition"
              title="다음 슬라이드 (→)"
            >
              다음 ▶
            </button>
          </div>
        </div>
      </div>

      {/* 2. 브리핑 무대(Stage) 및 PPT 스크린 프레임 */}
      <div className="p-3 sm:p-5 md:p-7 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.09),_transparent_65%)]">
        {/* PPT 와이드스크린 캔버스 */}
        <div className="relative group rounded-2xl border-2 border-emerald-400/50 bg-gradient-to-br from-[#0b1324] via-[#0f172a] to-[#081c18] shadow-[0_0_50px_rgba(16,185,129,0.16)] overflow-hidden">
          
          {/* PPT 상단 6구간 챕터별 진행률 바 (클릭 시 해당 슬라이드 점프) */}
          <div className="grid grid-cols-6 gap-1.5 px-5 pt-4 pb-2 bg-slate-950/50">
            {SLIDE_TABS.map((tab, idx) => {
              const barWidth =
                idx < currentSlide ? '100%' : idx === currentSlide ? `${progress}%` : '0%';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectSlide(idx)}
                  className="group/bar text-left focus:outline-none"
                  title={`${tab.short} 슬라이드로 이동`}
                >
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-100 ease-linear"
                      style={{ width: barWidth }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* 좌/우 PPT 프레젠테이션 호버 네비게이션 버튼 */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="이전 슬라이드"
            className="hidden md:flex items-center justify-center w-10 h-14 rounded-r-2xl bg-slate-950/75 hover:bg-emerald-500 text-slate-300 hover:text-slate-950 border-y border-r border-slate-700/80 absolute left-0 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 transition-all font-black shadow-xl"
          >
            ◀
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="다음 슬라이드"
            className="hidden md:flex items-center justify-center w-10 h-14 rounded-l-2xl bg-slate-950/75 hover:bg-emerald-500 text-slate-300 hover:text-slate-950 border-y border-l border-slate-700/80 absolute right-0 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 transition-all font-black shadow-xl"
          >
            ▶
          </button>

          {/* PPT 슬라이드 내부 본문 영역 */}
          <div className="px-6 sm:px-9 md:px-12 pt-4 pb-6 min-h-[430px] md:min-h-[460px] flex flex-col justify-between">
            <div>
              {/* PPT 슬라이드 헤더 (장표 번호 + 타이틀 + 우측 브랜드 마크) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3.5 mb-6">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-[11px] font-mono font-black tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                      {SLIDE_TABS[currentSlide].code}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      B tv 미디어 소식지 · {report.issueMonth}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl md:text-[26px] font-black text-white tracking-tight">
                    {SLIDE_TABS[currentSlide].title}
                  </h2>
                </div>

                {/* PPT 우측 상단 로고 워터마크 */}
                <div className="hidden sm:flex flex-col items-end text-right">
                  <span className="text-xs font-black tracking-wider text-emerald-400">
                    SK broadband
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    B tv Media Briefing
                  </span>
                </div>
              </div>

              {/* SLIDE 0: 이달의 핵심 요약 & 4대 지표 */}
              {currentSlide === 0 && (
                <div className="space-y-6">
                  <div className="bg-emerald-950/60 border-l-4 border-emerald-400 p-4 sm:p-5 rounded-r-2xl text-sm sm:text-base md:text-lg text-slate-100 font-bold leading-relaxed shadow-inner">
                    📌 {report.keyTakeaway}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
                      <div className="text-xs text-slate-400 font-bold">40대+ 실시간 시청</div>
                      <div className="text-3xl md:text-4xl font-black text-emerald-400 font-mono mt-2">
                        {report.metrics.targetShare40Plus}
                      </div>
                      <div className="text-xs text-slate-300 mt-2">{report.metrics.targetShareSub}</div>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
                      <div className="text-xs text-slate-400 font-bold">40대+ 핫딜 이용</div>
                      <div className="text-3xl md:text-4xl font-black text-amber-400 font-mono mt-2">
                        {report.metrics.hotdealShare40Plus}
                      </div>
                      <div className="text-xs text-slate-300 mt-2">{report.metrics.hotdealShareSub}</div>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
                      <div className="text-xs text-slate-400 font-bold">전 연령 1위 채널</div>
                      <div className="text-2xl md:text-3xl font-black text-sky-300 mt-2.5">
                        {report.metrics.topChannelAll}
                      </div>
                      <div className="text-xs text-slate-300 mt-2">{report.metrics.topChannelSub}</div>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl shadow-lg">
                      <div className="text-xs text-slate-400 font-bold">전 연령 1위 프로그램</div>
                      <div className="text-xl md:text-2xl font-black text-purple-300 mt-3">
                        {report.metrics.topProgramAll}
                      </div>
                      <div className="text-xs text-slate-300 mt-2">{report.metrics.topProgramSub}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 1: 01. 연령대별 시청 점유율 */}
              {currentSlide === 1 && (
                <div className="space-y-4">
                  <p className="text-xs sm:text-sm md:text-base text-slate-200 font-medium">
                    50대(<strong className="text-emerald-400">26.9%</strong>) 1위, 40대(<strong className="text-emerald-400">23.1%</strong>) 2위, 60대(<strong className="text-emerald-400">21.9%</strong>) 3위로 40대 이상이 전체 시청의 <strong className="text-amber-300">83.7%</strong>를 점유합니다.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 bg-slate-950/90 p-5 rounded-2xl border border-slate-700/80">
                    {report.ageShares.map((item) => (
                      <div key={item.age} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className={item.isCore ? 'text-white' : 'text-slate-400'}>{item.age}</span>
                          <span className={`font-mono ${item.isCore ? 'text-emerald-400' : 'text-slate-400'}`}>
                            {item.share}% <span className="text-[11px] text-slate-500">({item.peak})</span>
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.isCore ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-slate-600'
                            }`}
                            style={{ width: `${Math.min(item.share * 3.2, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-emerald-950/50 border border-emerald-500/40 p-3.5 rounded-xl text-xs sm:text-sm text-emerald-200">
                    💡 <strong>광고주 인사이트:</strong> OTT 이탈이 많은 10~30대(15.9%) 대비 구매력 최강 40~60대가 볼륨을 주도하는 광고 효율 최강 구조입니다.
                  </div>
                </div>
              )}

              {/* SLIDE 2: 02. 시청시간대 분포 */}
              {currentSlide === 2 && (
                <div className="space-y-4">
                  <p className="text-xs sm:text-sm md:text-base text-slate-200 font-medium">
                    40+ 세대는 오전(06~12시)과 오후(12~18시) 주간 시간대 합산 비중이 <strong className="text-amber-300">47.4~51.1%</strong>로 저녁 시간대(32~34%)보다 높습니다.
                  </p>
                  <div className="space-y-3 bg-slate-950/90 p-5 rounded-2xl border border-slate-700/80">
                    {report.timeDistributions.map((row) => (
                      <div key={row.age} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-white">{row.age}</span>
                          <span className="font-mono text-xs text-slate-300">
                            주간(오전+오후) <strong className="text-emerald-400">{row.daySum}%</strong> · 저녁{' '}
                            <strong className="text-amber-300">{row.evening}%</strong> · 심야 {row.night}%
                          </span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-800 rounded-full overflow-hidden flex">
                          <div className="bg-emerald-500 h-full" style={{ width: `${row.daySum}%` }} title="오전+오후" />
                          <div className="bg-amber-400 h-full" style={{ width: `${row.evening}%` }} title="저녁" />
                          <div className="bg-slate-600 h-full" style={{ width: `${row.night}%` }} title="심야" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-emerald-950/50 border border-emerald-500/40 p-3.5 rounded-xl text-xs sm:text-sm text-emerald-200">
                    💡 <strong>광고주 인사이트:</strong> 재원 확보가 용이한 오전·오후 비피크 시간대에도 40+ 핵심 세대 도달이 충분하며, 저녁 20~22시는 전 연령 황금 피크 구간입니다.
                  </div>
                </div>
              )}

              {/* SLIDE 3: 03~06. 선호 채널·프로그램 & 장르 수렴 분석 */}
              {currentSlide === 3 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl space-y-2">
                      <div className="text-xs font-bold text-sky-400">📺 전 연령 1위 채널</div>
                      <div className="text-xl font-black text-white">MBC Every1</div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        10~70대 공통 1위. 단일 채널 집행으로 50~70대 동시 도달 가능 (80대는 KBS1 1위).
                      </p>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl space-y-2">
                      <div className="text-xs font-bold text-amber-400">🎬 최강 킬러 프로그램</div>
                      <div className="text-lg font-black text-white">나 혼자 산다 · 21세기 대군부인</div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        ‘나 혼자 산다’는 MBC Every1 내 전 연령 점유율 21% 이상을 기록한 단일 최강 프로그램입니다.
                      </p>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700/80 p-5 rounded-2xl space-y-2">
                      <div className="text-xs font-bold text-purple-400">📊 연령별 장르 수렴</div>
                      <div className="text-base font-black text-white">40~50대 예능 → 60~70대 뉴스</div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        40대 예능·드라마 32.1% 우세, 60대(25.5%)·70대(27.0%)부터 뉴스계열로 역전됩니다.
                      </p>
                    </div>
                  </div>
                  <div className="bg-emerald-950/50 border border-emerald-500/40 p-3.5 rounded-xl text-xs sm:text-sm text-emerald-200">
                    💡 <strong>광고주 인사이트:</strong> 40~50대는 예능(MBC Every1·MBC), 60~70대는 뉴스(YTN·연합뉴스TV), 80대는 KBS1 교양(아침마당·인간극장) 집중 집행이 효과적입니다.
                  </div>
                </div>
              )}

              {/* SLIDE 4: 07~08. B tv 핫딜 채널 이용 분석 */}
              {currentSlide === 4 && (
                <div className="space-y-5">
                  <p className="text-xs sm:text-sm md:text-base text-slate-200 font-medium">
                    B tv 핫딜 이용의 <strong className="text-amber-300">81.3%</strong>가 40+ 세대이며, 특히 <strong>50대(27.8%)와 60대(28.5%)</strong>가 전체의 <strong className="text-emerald-400">56.3%</strong>를 주도합니다.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {report.hotdealStats
                      .filter((h) => h.isCore)
                      .slice(0, 4)
                      .map((h) => (
                        <div key={h.age} className="bg-slate-950/90 border border-slate-700/80 p-4 rounded-2xl text-center shadow-lg">
                          <div className="text-xs font-bold text-slate-400">{h.age} 핫딜 비중</div>
                          <div className="text-3xl font-black text-amber-400 font-mono my-1.5">{h.share}%</div>
                          <div className="text-xs text-emerald-400 font-bold">상품당 {h.users}</div>
                        </div>
                      ))}
                  </div>
                  <div className="bg-emerald-950/50 border border-emerald-500/40 p-3.5 rounded-xl text-xs sm:text-sm text-emerald-200">
                    💡 <strong>커머스 포인트:</strong> 50대·60대 TOP20 인기 상품(활전복·인견 투피스·불닭발)이 100% 일치하여 리모컨 재핑 → 전화/LMS 모바일 결제 전환이 즉각 발생합니다.
                  </div>
                </div>
              )}

              {/* SLIDE 5: 09. 핵심 추천 광고 업종 x 연령 매핑 */}
              {currentSlide === 5 && (
                <div className="overflow-x-auto rounded-2xl border border-slate-700/80 bg-slate-950/95 shadow-inner">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-900 text-slate-300 font-bold border-b border-slate-700">
                      <tr>
                        <th className="p-3">연령대</th>
                        <th className="p-3">추천 업종 1순위</th>
                        <th className="p-3">추천 업종 2순위</th>
                        <th className="p-3">추천 채널</th>
                        <th className="p-3">추천 시간대</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      {report.recommendedSectors.map((sec) => (
                        <tr key={sec.ageGroup}>
                          <td className="p-3 font-black text-emerald-400">{sec.ageGroup}</td>
                          <td className="p-3 font-bold text-white">{sec.sector1}</td>
                          <td className="p-3">{sec.sector2}</td>
                          <td className="p-3 text-sky-300 font-semibold">{sec.channels}</td>
                          <td className="p-3 font-mono text-xs text-slate-400">{sec.timeSlots}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* PPT 슬라이드 최하단 상태바 & 페이지 번호 스탬프 */}
            <div className="mt-6 pt-3 border-t border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center space-x-2">
                <span className="text-emerald-400 font-bold">●</span>
                <span>대행사 및 랩사 배포용 공식 브리핑 자료 · B tv 광고영업팀</span>
              </div>
              <div className="font-mono font-black text-xs text-emerald-300 bg-slate-950 border border-slate-700 px-3 py-0.5 rounded-full">
                {String(currentSlide + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
              </div>
            </div>
          </div>
        </div>

        {/* 3. 하단 PPT 슬라이드 목차(썸네일 스트립) 바 */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {SLIDE_TABS.map((tab, idx) => {
            const active = currentSlide === idx;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSlide(idx)}
                className={`p-2.5 rounded-xl text-left transition border flex flex-col justify-between ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md shadow-emerald-500/10'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span
                  className={`text-[10px] font-mono font-black ${
                    active ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  {tab.code}
                </span>
                <span className="text-xs font-extrabold truncate mt-0.5">{tab.short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function MediaNewsView() {
  const [report, setReport] = useState(DEFAULT_APRIL_REPORT);

  // Firestore에 최신 AI 리포트가 등록되면 자동으로 동기화
  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(
      doc(db, 'settings', 'media_news'),
      (docSnap) => {
        if (docSnap.exists() && docSnap.data()?.issueMonth) {
          setReport((prev) => ({ ...prev, ...docSnap.data() }));
        }
      },
      (err) => console.error('Firestore news sync error:', err)
    );
    return () => unsub();
  }, []);

  return (
    <div className="space-y-8 py-2 text-slate-100">
      {/* 상단 자동 재생 브리핑 슬라이드 */}
      <BriefingSlidePlayer report={report} />

      {/* 하단 전체 상세 리포트 표 영역 */}
      <section className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h3 className="text-lg font-extrabold text-white flex items-center space-x-2">
            <span className="text-emerald-400 font-mono">DETAIL</span>
            <span>연령대별 시청 점유율 및 피크 시간대 상세표 ({report.issueMonth})</span>
          </h3>
          <span className="text-xs text-slate-400">대행사 및 랩사 배포용 원문 데이터</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-800">
              <tr>
                <th className="p-3">구분</th>
                {report.ageShares.map((item) => (
                  <th key={item.age} className={`p-3 ${item.isCore ? 'text-emerald-400' : ''}`}>
                    {item.age}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono text-slate-300">
              <tr>
                <td className="p-3 font-bold text-white font-sans">시청 점유율</td>
                {report.ageShares.map((item) => (
                  <td key={item.age} className={`p-3 ${item.isCore ? 'font-bold text-emerald-400' : ''}`}>
                    {item.share}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-bold text-white font-sans">피크 시간대</td>
                {report.ageShares.map((item) => (
                  <td key={item.age} className="p-3">
                    {item.peak}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 하단 광고 집행 문의 푸터 */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-400">
        <div>
          <div className="font-bold text-white text-sm">광고 집행 및 리포트 관련 문의</div>
          <div className="mt-1">B tv 광고 영업팀 | btv_ad@skbroadband.com</div>
        </div>
        <div className="text-right text-[11px]">
          ※ 본 소식지는 매월 초 자동 발행됩니다.
        </div>
      </div>
    </div>
  );
}