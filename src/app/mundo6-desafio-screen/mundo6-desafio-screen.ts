
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  DesafioService,
  Desafio
} from '../service/desafio.service';
import { AudioService } from '../services/audio';
import { Recompensas } from '../recompensa-screen/recompensa-screen';
import { CompraDicas } from '../compra-dicas/compra-dicas';
import { ErroConsulta } from '../erro-consulta/erro-consulta';
import { JogadorService } from '../service/jogador.service';
import { catchError, map, Observable, throwError } from 'rxjs';
import { GuiaAventureiro } from '../guia-aventureiro/guia-aventureiro';


@Component({
  imports: [
    CommonModule,
    FormsModule,
    Recompensas,
    CompraDicas,
    ErroConsulta,
    GuiaAventureiro
  ],
  selector: 'app-mundo6-desafio-screen',
  styleUrl: './mundo6-desafio-screen.scss',
  templateUrl: './mundo6-desafio-screen.html',
})

export class Mundo6DesafioScreen implements OnInit {
  
  mundoId!: number;
  proximoDesafio!: number;
  iconsSoundOnByMundo: Record<number, string> = {
    6: '/assets/elementos/outros/sound-on.webp',
  };

  iconsSoundOffByMundo: Record<number, string> = {
    6: '/assets/elementos/outros/sound-off.webp',
  };
 

  private router = inject(Router);

  desafioId!: number;

  desafio: Desafio | null = null;


  sqlQuery: string = '';

  resultColumns: string[] = [];
  resultRows: any[][] = [];

  mostrarErroResultado = false;
  mostrarErroConsulta = false;
  mostrarHelp = false;
  consultaComErro = '';

  mostrarModalRecompensas = false;
  recompensasGanhos: any[] = [];
  conquistasGanhos: any[] = [];
  ouroGanho = 0;
  xpGanho = 0;

  carregando = false;

  mostrarCompraDicas = false;

  dicas: any[] = [];

  carregandoDicas = false;

  comprandoDicaId: number | null = null;

  mensagemErroDica = '';
  mensagemRecompensa = '';

  mostrarBotaoExecutar = false;

  constructor(
    private route: ActivatedRoute,
    private desafioService: DesafioService,
    public audioService: AudioService,
    private jogadorService: JogadorService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));

      if (!Number.isInteger(id) || id <= 0) {
        console.error('ID do desafio inválido:', params.get('id'));
        return;
      }

      this.desafioId = id;

      // Limpa os dados do desafio anterior
      this.desafio = null;
      this.sqlQuery = '';
      this.resultColumns = [];
      this.resultRows = [];

      this.mostrarErroResultado = false;
      this.mostrarErroConsulta = false;
      this.mostrarModalRecompensas = false;

      this.carregando = true;

      this.carregarMundo();
    });
  }

  carregarMundo(): void {
    this.getMundoIdByDesafio(this.desafioId).subscribe({
      next: mundoId => {

        this.mundoId = Number(mundoId);

        if (this.mundoId !== 6) {
          this.router.navigate(
            ['/desafios', this.desafioId],
            { replaceUrl: true }
          );
          return;
        }

        this.carregarDesafio();
      },
      error: erro => {
        console.error('Erro ao carregar mundo:', erro);
        this.carregando = false;
      }
    });
  }
    
  carregarDesafio(): void {
    this.desafioService.buscarDesafio(this.desafioId).subscribe({
      next: desafio => {
        this.desafio = desafio;

        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: erro => {
        console.error('Erro ao carregar desafio:', erro);
        this.carregando = false;
      }
    });
  }



  abrirDica(): void {
    this.mostrarCompraDicas = true;
  }

  fecharCompraDicas(): void {
    this.mostrarCompraDicas = false;
  }

  abrirModalRecompensas(resposta: any): void {

    const itens = resposta.itensRecebidos ?? [];
    const conquistas = resposta.conquistasDesbloqueadas ?? [];

    this.recompensasGanhos = itens.map((item: any) => ({
      id: item.ITEM_ID ?? item.itemId,
      nome: item.NOME ?? item.nome,
      descricao: item.DESCRICAO ?? item.descricao,
      imagem: this.normalizarImagem(item.IMAGEM ?? item.imagem),
      quantidade: item.QUANTIDADE ?? item.quantidade ?? 1
    }));

    this.conquistasGanhos = conquistas.map((conquista: any) => ({
      id: conquista.CONQUISTA_ID ?? conquista.conquistaId,
      nome: conquista.NOME ?? conquista.nome,
      descricao: conquista.DESCRICAO ?? conquista.descricao,
      imagem: this.normalizarImagem(conquista.IMAGEM ?? conquista.imagem)
    }));

    this.ouroGanho = resposta.ouroGanho ?? 0;
    this.xpGanho = resposta.xpGanho ?? 0;

    // Usa o ID do desafio atual como referência
    this.proximoDesafio = this.desafioId + 1;

    this.mostrarModalRecompensas = true;

    this.cdr.detectChanges();
  }

  normalizarImagem(imagem: string): string {
    if (!imagem) {
      return '';
    }

    return imagem.startsWith('/') ? imagem : '/' + imagem;
  }
  
  recompensaSound(): void {
    this.audioService.playSfx(
      'assets/audio/recompensa-sound.mp3'
    );
  }

  erroConsultaSound(): void {
    this.audioService.playSfx(
      'assets/audio/erro-consulta-sound.mp3'
    );
  }
  
  
  previewResult(): void {
    this.mostrarBotaoExecutar = false;

    if (!this.desafio) {
      return;
    }

    if (!this.sqlQuery.trim()) {
      this.resultColumns = [];
      this.resultRows = [];
      this.cdr.detectChanges();
      this.animarErroResultado();

      return;
    }

    const sql = this.sqlQuery.trim();
    const jogadorId = this.jogadorService.obterId();

    if (jogadorId === null) {
      console.error('Nenhum jogador identificado.');
      this.router.navigate(['/']);
      return;
    }

    this.carregando = true;

    this.desafioService
      .previewSql(this.desafio.id, sql, jogadorId)
      .subscribe({

        next: (resposta) => {
          if (resposta.resultado) {

            this.resultColumns = resposta.resultado.colunas;
            this.cdr.detectChanges();

            this.resultRows = resposta.resultado.linhas;
            this.cdr.detectChanges();

            if (this.resultColumns.length === 0 || this.resultRows.length === 0) {
              this.animarErroResultado();
            }
            // Exibe o botão somente se houver um resultado válido
            this.mostrarBotaoExecutar =
              this.resultColumns.length > 0 &&
              this.resultRows.length > 0;
          }
          
          this.carregando = false;
          this.cdr.detectChanges();
        },

        error: (erro) => {

          console.error('Erro ao executar SQL:', erro);

          this.carregando = false;
          this.animarErroResultado();
          this.cdr.detectChanges();
        }
      });
  }
  
  executeQuery(): void {

    if (!this.desafio) {
      return;
    }

    if (!this.sqlQuery.trim()) {
      this.resultColumns = [];
      this.resultRows = [];
      this.cdr.detectChanges();
      this.animarErroResultado();

      return;
    }

    const sql = this.sqlQuery.trim();
    const jogadorId = this.jogadorService.obterId();

    if (jogadorId === null) {
      console.error('Nenhum jogador identificado.');
      this.router.navigate(['/']);
      return;
    }

    this.carregando = true;

    this.desafioService
      .executarSql(this.desafio.id, sql, jogadorId)
      .subscribe({

        next: (resposta) => {

          if (resposta.resultado) {

            this.resultColumns = resposta.resultado.colunas;
            this.cdr.detectChanges();

            this.resultRows = resposta.resultado.linhas;
            this.cdr.detectChanges();

            if (
              this.resultColumns.length === 0 ||
              this.resultRows.length === 0
            ) {
              this.animarErroResultado();
            }

          }

          if (!resposta.desafioConcluido) {
            this.abrirErroConsulta(sql);
            this.erroConsultaSound();
            this.animarErroResultado();
          }

          if (resposta.sucesso && resposta.desafioConcluido) {

            const recebeuRecompensa =
              resposta.xpGanho > 0 ||
              resposta.ouroGanho > 0 ||
              (resposta.itensRecebidos?.length ?? 0) > 0 ||
              (resposta.conquistasDesbloqueadas?.length ?? 0) > 0;

            if (recebeuRecompensa) {
              this.mensagemRecompensa = '';
              this.recompensaSound();
            } else {
              this.mensagemRecompensa = 'Desafio já concluído';
            }

            this.abrirModalRecompensas(resposta);
          }

        },

        error: (erro) => {

          console.error('Erro ao executar SQL:', erro);

          this.carregando = false;
          this.animarErroResultado();
          this.cdr.detectChanges();

        }
      });

  }

  animarErroResultado(): void {

    this.mostrarErroResultado = true;

    this.cdr.detectChanges();

    setTimeout(() => {

      this.mostrarErroResultado = false;

      this.cdr.detectChanges();

    }, 500);

  }

  abrirErroConsulta(sql: string): void {
    console.error("Abrindo erro consulta");
    this.consultaComErro = sql;
    this.mostrarErroConsulta = true;
  }

  tentarNovamente(): void {
    this.mostrarErroConsulta = false;
  }

  voltarDesafios(): void {
    this.router.navigate(['/desafios/capitulo', this.mundoId]);
  }

  get iconSom(): string {
    const somLigado =
      this.audioService.isPlaying() &&
      !this.audioService.isMuted() &&
      this.audioService.getVolume() > 0;

    return somLigado
      ? this.iconsSoundOnByMundo[6]
      : this.iconsSoundOffByMundo[6];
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

  getMundoIdByDesafio(desafioId: number): Observable<number> {
    return this.desafioService.buscarDesafio(desafioId).pipe(
      map((desafio) => desafio.capituloId),
      
      catchError((erro) => {
        console.error('Erro ao carregar desafio:', erro);
        return throwError(() => erro);
      })
    )
  }
  
  mostrarHelpModal(): void {
    this.mostrarHelp = true;
    this.audioService.playSfx("/assets/audio/body-impact.mp3");
  }

  fecharHelpModal(): void {
    this.mostrarHelp = false;
  }
}
