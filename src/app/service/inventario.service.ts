
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  ItemInventario,
  ConquistaInventario,
  DicasCompradas
} from '../inventario/inventario';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {

  //private readonly apiUrl = 'http://localhost:8080/api/inventario';
  // private apiUrl = 'http://localhost:8080/api/inventario';
  private apiUrl = 'https://sql-quest-backend.onrender.com/api/inventario'

  constructor(private http: HttpClient) {}

  listar(jogadorId: number): Observable<ItemInventario[]> {

    const params = new HttpParams()
      .set('jogadorId', jogadorId);

    return this.http.get<ItemInventario[]>(this.apiUrl, { params });
  }

  listarConquistas(jogadorId: number): Observable<ConquistaInventario[]> {

    const params = new HttpParams()
      .set('jogadorId', jogadorId);

    return this.http.get<ConquistaInventario[]>(
      `${this.apiUrl}/conquistas`,
      { params }
    );
  }


  listarDicas(jogadorId: number): Observable<DicasCompradas[]> {

    const params = new HttpParams()
      .set('jogadorId', jogadorId);

    return this.http.get<DicasCompradas[]>(
      `${this.apiUrl}/dicas`,
      { params }
    );
  }  
  
}
