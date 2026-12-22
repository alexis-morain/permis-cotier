import Capacitor
import StoreKit

/// Le greffon `Pourboire` : un pourboire par achat intégré (StoreKit 2),
/// trois consommables, rien de débloqué en échange.
///
/// - `produits()` rend `{ produits: [{ id, nom, prix }] }`, du moins cher au
///   plus cher. `prix` est `displayPrice` : jamais un prix écrit dans l'app.
///   Vide si les produits ne sont pas (encore) en vente : le web cache alors
///   tout le bloc.
/// - `acheter({ id })` rend `{ etat }` : `achete`, `annule`, `en-attente`
///   (accord parental), `echec`. La transaction est vérifiée
///   (`VerificationResult`) puis terminée par `finish()`.
///
/// `PourboireEcoute.demarrer()`, appelé au lancement par `AppDelegate`, écoute
/// `Transaction.updates` pour terminer ce qui était en suspens (achat en
/// attente d'accord, app tuée avant `finish()`) : Apple l'exige. Une seule
/// écoute pour toute l'app, alors que chaque onglet a son greffon.
///
/// Rien ne sort de l'appareil, rien ne s'écrit : pas de compteur, pas de reçu
/// gardé. Vaut sur iPhone, iPad et Mac Catalyst.
enum PourboireEcoute {
    private static var tache: Task<Void, Never>?

    static let identifiants = [
        "fr.lepermiscotier.app.pourboire.petit",
        "fr.lepermiscotier.app.pourboire.moyen",
        "fr.lepermiscotier.app.pourboire.grand"
    ]

    static func demarrer() {
        guard tache == nil else { return }
        tache = Task.detached(priority: .background) {
            for await resultat in Transaction.updates {
                if case .verified(let transaction) = resultat {
                    await transaction.finish()
                }
            }
        }
    }
}

@objc(PourboirePlugin)
public class PourboirePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PourboirePlugin"
    public let jsName = "Pourboire"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "produits", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "acheter", returnType: CAPPluginReturnPromise)
    ]

    @objc func produits(_ call: CAPPluginCall) {
        Task {
            do {
                let trouves = try await Product.products(for: PourboireEcoute.identifiants)
                let liste = trouves
                    .filter { $0.type == .consumable }
                    .sorted { $0.price < $1.price }
                    .map { ["id": $0.id, "nom": $0.displayName, "prix": $0.displayPrice] }
                call.resolve(["produits": liste])
            } catch {
                // Pas de réseau, App Store injoignable : comme « rien en vente ».
                call.resolve(["produits": [[String: String]]()])
            }
        }
    }

    @objc func acheter(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), PourboireEcoute.identifiants.contains(id) else {
            call.reject("Produit inconnu")
            return
        }
        Task {
            do {
                guard let produit = try await Product.products(for: [id]).first else {
                    call.resolve(["etat": "echec"])
                    return
                }
                switch try await produit.purchase() {
                case .success(let resultat):
                    switch resultat {
                    case .verified(let transaction):
                        await transaction.finish()
                        call.resolve(["etat": "achete"])
                    case .unverified:
                        call.resolve(["etat": "echec"])
                    }
                case .userCancelled:
                    call.resolve(["etat": "annule"])
                case .pending:
                    call.resolve(["etat": "en-attente"])
                @unknown default:
                    call.resolve(["etat": "echec"])
                }
            } catch {
                call.resolve(["etat": "echec"])
            }
        }
    }
}
