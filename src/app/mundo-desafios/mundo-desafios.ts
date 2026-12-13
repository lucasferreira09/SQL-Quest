import { CommonModule } from '@angular/common';
import { ChangeDetectorRef } from '@angular/core';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Desafio, DesafioService} from '../service/desafio.service';
import { NgClass } from '@angular/common';
import { AudioService } from '../services/audio';
import { JogadorService } from '../service/jogador.service';


@Component({
  selector: 'app-mundo-desafios',
  standalone: true,
  imports: [CommonModule, NgClass],
  templateUrl: './mundo-desafios.html',
  styleUrl: './mundo-desafios.scss'
})
export class MundoDesafios implements OnInit {

  desafios: Desafio[] = [];

  desafioSelecionado: Desafio | null = null;

  capituloId!: number;

  progress = 0;
  desafiosConcluidos: number[] = [];

  mundoId!: number;
  imagensMundos: Record<number, string> = {
    1: 'assets/mundos_background/mundo1_background.webp',
    2: 'assets/mundos_background/mundo2_background.webp',
    3: 'assets/mundos_background/mundo3_background.webp',
    4: 'assets/mundos_background/mundo4_background.webp',
    5: 'assets/mundos_background/mundo5_background.webp',
    6: 'assets/mundos_background/mundo6_background.webp',
  };

  
  iconsSoundOnByMundo: Record<number, string> = {
    1: '/assets/elementos/outros/sound-on.webp',
    2: '/assets/elementos/outros/sound-on.webp',
    3: '/assets/elementos/outros/sound-on.webp',
    4: '/assets/elementos/outros/sound-on.webp',
    5: '/assets/elementos/outros/sound-on.webp',
    6: '/assets/elementos/outros/sound-on.webp',
  };

  iconsSoundOffByMundo: Record<number, string> = {
    1: '/assets/elementos/outros/sound-off.webp',
    2: '/assets/elementos/outros/sound-off.webp',
    3: '/assets/elementos/outros/sound-off.webp',
    4: '/assets/elementos/outros/sound-off.webp',
    5: '/assets/elementos/outros/sound-off.webp',
    6: '/assets/elementos/outros/sound-off.webp',
  };

imagemFundo = this.imagensMundos[1];


  constructor(
    private desafioService: DesafioService,
    public audioService: AudioService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private jogadorService: JogadorService
  ) {}

  ngOnInit(): void {
    
    this.mundoId = Number(this.route.snapshot.paramMap.get('id'));
    this.capituloId = this.mundoId;

    this.imagemFundo = this.imagensMundos[this.mundoId] ?? this.imagensMundos[1];

    this.carregarDesafios();
    this.carregarProgresso();
  }


  carregarDesafios(): void {

    this.desafioService
      .listarDesafiosPorCapitulo(this.capituloId)
      .subscribe({

        next: (desafios) => {

          this.desafios = desafios;

          if (desafios.length > 0) {
            this.desafioSelecionado = desafios[0];
          }

          this.cdr.detectChanges();
        },

        error: (erro) => {

          console.error(
            'Erro ao carregar desafios:',
            erro
          );

        }

      });
  }

  desafioDisponivel(desafio: any): boolean {

    if (desafio.ordem === 1) {
      return true;
    }

    const desafioAnterior = this.desafios.find(
      d => d.ordem === desafio.ordem - 1
    );

    if (!desafioAnterior) {
      return false;
    }

    return this.desafiosConcluidos.includes(
      desafioAnterior.id
    );
  }

  desafioConcluido(desafio: any): boolean {

    return this.desafiosConcluidos.includes(desafio.id);
  }


  selecionarDesafio(desafio: Desafio): void {

    if (!this.desafioDisponivel(desafio)) {
      return;
    }
    
    this.desafioSelecionado = desafio;

  }


  iniciarDesafio(): void {

    if (!this.desafioSelecionado) {
      return;
    }

    const desafioId = this.desafioSelecionado.id;

    // Mundo 6: abre diretamente a tela específica
    if (this.mundoId === 6) {
      this.router.navigate(['/capitulo/6', desafioId]);
      return;
    }

    // Demais mundos: mantém a navegação atual
    this.router.navigate(['/desafios', desafioId]);
  }

  back(): void {
    window.history.back();
  }

  carregarProgresso(): void {

    const jogadorId = this.jogadorService.obterId();

    if (jogadorId === null) {
      console.error('Nenhum jogador identificado.');
      this.router.navigate(['/']);
      return;
    }

    this.desafioService
      .buscarDesafiosConcluidos(jogadorId)
      .subscribe({
        next: (desafiosConcluidos) => {

          this.desafiosConcluidos = desafiosConcluidos;
          this.cdr.detectChanges();
        },

        error: (erro) => {
          console.error(
            'Erro ao carregar progresso:',
            erro
          );
        }
      });
  }

  voltarAoMapa(): void {
    this.router.navigate(['/mundos']);
  }

  toggleMusic(): void {
    if (this.audioService.isPlaying()) {
      this.audioService.pause();
    } else {
      this.audioService.play();
    }
  }

  changeVolume(event: Event): void {
    const input = event.target as HTMLInputElement;
    const volume = Number(input.value);

    this.audioService.setVolume(volume);

    if (volume === 0 && !this.audioService.isMuted()) {
      this.audioService.toggleMute();
    } else if (volume > 0 && this.audioService.isMuted()) {
      this.audioService.toggleMute();
    }
  }

  get iconSom(): string {
    const somLigado =
      this.audioService.isPlaying() &&
      !this.audioService.isMuted() &&
      this.audioService.getVolume() > 0;

    return somLigado
      ? this.iconsSoundOnByMundo[1]
      : this.iconsSoundOffByMundo[1];
  }
}